import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import {
  runAccountSupportTurn,
  SupportChatMessage,
  supportChatRequestSchema,
} from '@/lib/aiSupportAgent';
import { redactSensitiveContent } from '@/lib/accountSupportService';
import { checkRateLimit, getClientIp, sanitizeText } from '@/lib/security-core';

function buildConversationTitle(firstMessage: string): string {
  const cleaned = sanitizeText(redactSensitiveContent(firstMessage))
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'Account Support Chat';
  return cleaned.length > 52 ? `${cleaned.slice(0, 49)}...` : cleaned;
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`ai-account-support:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        errorCode: 'RATE_LIMIT_EXCEEDED',
        error: `Too many AI support messages sent. Please wait ${rl.retryAfterSec} seconds before sending another message.`,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(rl.retryAfterSec) },
      }
    );
  }

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = supportChatRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          errorCode: 'VALIDATION_ERROR',
          error: parsed.error.issues[0]?.message || 'Invalid chat conversation payload.',
        },
        { status: 400 }
      );
    }

    const currentUser = await getCurrentUser();
    const { conversationId, messages: clientMessages } = parsed.data;
    const latestUserMessage = clientMessages[clientMessages.length - 1];

    if (!latestUserMessage || latestUserMessage.role !== 'user') {
      return NextResponse.json(
        {
          errorCode: 'VALIDATION_ERROR',
          error: 'The latest message must be from the user.',
        },
        { status: 400 }
      );
    }

    // Reject unauthenticated guests trying to reference a stored conversation ID
    if (!currentUser && conversationId) {
      return NextResponse.json(
        {
          errorCode: 'UNAUTHORIZED_CONVERSATION',
          error: 'Please log in to access saved conversation threads.',
        },
        { status: 401 }
      );
    }

    let messagesForModel: SupportChatMessage[] = clientMessages;
    let verifiedConversationId: string | null = null;
    let verifiedConversationTitle: string | null = null;

    // For authenticated customers, load & enforce ownership on their saved conversation history
    if (currentUser && conversationId) {
      const existingConv = await prisma.supportConversation.findUnique({
        where: { id: conversationId },
        include: {
          messages: {
            orderBy: { createdAt: 'asc' },
            take: 22,
          },
        },
      });

      if (!existingConv) {
        return NextResponse.json(
          { errorCode: 'NOT_FOUND', error: 'Conversation thread not found.' },
          { status: 404 }
        );
      }

      if (existingConv.userId !== currentUser.id) {
        return NextResponse.json(
          {
            errorCode: 'FORBIDDEN_CONVERSATION',
            error: 'Access denied: this conversation belongs to another account.',
          },
          { status: 403 }
        );
      }

      verifiedConversationId = existingConv.id;
      verifiedConversationTitle = existingConv.title;

      const dbHistory: SupportChatMessage[] = existingConv.messages.map((m) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.content,
      }));
      messagesForModel = [...dbHistory, latestUserMessage].slice(-24);
    }

    const result = await runAccountSupportTurn({
      messages: messagesForModel,
      currentUser,
      ipAddress: ip,
      userAgent: request.headers.get('user-agent') || undefined,
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          errorCode: result.errorCode,
          error: result.error,
        },
        { status: result.status }
      );
    }

    let savedConversationMeta: { id: string; title: string; updatedAt: string } | null = null;

    // Persist turn privately under currentUser.id in SQLite so they can resume anytime
    if (currentUser) {
      const safeUserText = redactSensitiveContent(latestUserMessage.content);
      const safeAssistantText = redactSensitiveContent(result.reply || '');
      const actionsJson = JSON.stringify(result.actions || []);
      const ticketJson = result.createdTicket ? JSON.stringify(result.createdTicket) : null;

      const persisted = await prisma.$transaction(async (tx) => {
        const now = new Date();
        let convId = verifiedConversationId;
        let convTitle = verifiedConversationTitle;

        if (!convId) {
          convTitle = buildConversationTitle(safeUserText);
          const created = await tx.supportConversation.create({
            data: {
              userId: currentUser.id,
              title: convTitle,
            },
          });
          convId = created.id;
        } else {
          await tx.supportConversation.update({
            where: { id: convId },
            data: { updatedAt: now },
          });
        }

        await tx.supportMessage.create({
          data: {
            conversationId: convId,
            role: 'user',
            content: safeUserText,
            actionsJson: '[]',
          },
        });

        await tx.supportMessage.create({
          data: {
            conversationId: convId,
            role: 'assistant',
            content: safeAssistantText,
            actionsJson,
            ticketJson,
          },
        });

        return {
          id: convId,
          title: convTitle || 'Account Support Chat',
          updatedAt: now.toISOString(),
        };
      });

      savedConversationMeta = persisted;
    }

    return NextResponse.json({
      reply: result.reply,
      actions: result.actions || [],
      createdTicket: result.createdTicket || null,
      passwordWarningTriggered: Boolean(result.passwordWarningTriggered),
      conversation: savedConversationMeta,
    });
  } catch {
    return NextResponse.json(
      {
        errorCode: 'INTERNAL_ERROR',
        error: 'An unexpected error occurred while processing your support request.',
      },
      { status: 500 }
    );
  }
}
