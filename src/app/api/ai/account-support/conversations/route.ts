import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, getCurrentUser, requireUser } from '@/lib/auth';

function serializeMessages(
  rows: Array<{
    id: string;
    role: string;
    content: string;
    actionsJson: string;
    ticketJson: string | null;
    createdAt: Date;
  }>
) {
  return rows.map((m) => {
    let actions: unknown[] = [];
    let ticket: unknown = null;
    try {
      actions = JSON.parse(m.actionsJson || '[]');
    } catch {
      actions = [];
    }
    if (m.ticketJson) {
      try {
        ticket = JSON.parse(m.ticketJson);
      } catch {
        ticket = null;
      }
    }
    return {
      id: m.id,
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.content,
      actions,
      ticket,
      createdAt: m.createdAt.toISOString(),
    };
  });
}

export async function GET(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({
        authenticated: false,
        conversations: [],
        activeConversation: null,
      });
    }

    const { searchParams } = request.nextUrl;
    const requestedId = searchParams.get('conversationId')?.trim();
    const loadLatest = searchParams.get('latest') === 'true';

    // Strictly scoped to currentUser.id so customers only ever see their own threads
    const conversations = await prisma.supportConversation.findMany({
      where: { userId: currentUser.id },
      orderBy: { updatedAt: 'desc' },
      take: 40,
      include: {
        _count: { select: { messages: true } },
      },
    });

    const formattedList = conversations.map((c) => ({
      id: c.id,
      title: c.title,
      messageCount: c._count.messages,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    }));

    let targetId: string | undefined = requestedId || undefined;
    if (!targetId && loadLatest && conversations.length > 0) {
      targetId = conversations[0].id;
    }

    if (!targetId) {
      return NextResponse.json({
        authenticated: true,
        conversations: formattedList,
        activeConversation: null,
      });
    }

    const conv = await prisma.supportConversation.findUnique({
      where: { id: targetId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!conv) {
      return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });
    }

    if (conv.userId !== currentUser.id) {
      return NextResponse.json(
        { error: 'Forbidden: you cannot access another customer conversation.' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      authenticated: true,
      conversations: formattedList,
      activeConversation: {
        id: conv.id,
        title: conv.title,
        createdAt: conv.createdAt.toISOString(),
        updatedAt: conv.updatedAt.toISOString(),
        messages: serializeMessages(conv.messages),
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to load support conversations.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const currentUser = await requireUser();
    const id = request.nextUrl.searchParams.get('id')?.trim();
    if (!id) {
      return NextResponse.json({ error: 'Conversation id is required.' }, { status: 400 });
    }

    const existing = await prisma.supportConversation.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });
    }

    if (existing.userId !== currentUser.id) {
      return NextResponse.json(
        { error: 'Forbidden: you cannot delete another customer conversation.' },
        { status: 403 }
      );
    }

    await prisma.supportConversation.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Failed to delete conversation.' }, { status: 500 });
  }
}
