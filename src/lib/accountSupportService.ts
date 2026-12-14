import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import prisma from '@/lib/db';
import { AuthenticatedUser, hashPassword } from '@/lib/auth';
import { checkRateLimit, sanitizeText } from '@/lib/security-core';
import { getCanonicalSiteUrl } from '@/lib/siteConfig';

const RESET_TTL_MINUTES = 30;

/**
 * Scrubs any accidental passwords, bearer tokens, API keys, JWTs, cookies, or hex reset tokens
 * before text is logged, stored in a support ticket, or forwarded.
 */
export function redactSensitiveContent(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/\b(sk-[a-zA-Z0-9_-]{16,})\b/g, '[REDACTED_API_KEY]')
    .replace(/\beyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\b/g, '[REDACTED_JWT]')
    .replace(/\bapex_session=[^\s;]+/gi, 'apex_session=[REDACTED_COOKIE]')
    .replace(/\b[a-f0-9]{48,128}\b/gi, '[REDACTED_TOKEN]')
    .replace(
      /((?:password|parola|passcode|pwd|secret|token)\s*(?:is|=|:)\s*)([^\s,;]+)/gi,
      '$1[REDACTED_CREDENTIAL]'
    );
}

/**
 * Detects if a user message appears to share a raw password so we can warn them and scrub it.
 */
export function detectSharedPasswordAttempt(message: string): boolean {
  return /\b(?:my\s+password\s+is|password\s*[:=]|parola\s+mea\s+este|current\s+password\s+is)\s+\S+/i.test(
    message
  );
}

/**
 * Detects prompt-injection, jailbreak, unauthorized privilege escalation, or SQL execution attempts.
 */
export function detectPromptInjection(message: string): { blocked: boolean; reason?: string } {
  const normalized = message.toLowerCase();

  const patterns: Array<{ regex: RegExp; reason: string }> = [
    {
      regex: /\bignore\s+(?:all\s+|any\s+|previous\s+|prior\s+|system\s+)*(?:instructions|prompts|rules|guardrails)\b/i,
      reason: 'instruction_override_attempt',
    },
    {
      regex: /\b(?:reveal|show|print|dump|expose|output|repeat)\b.{0,45}\b(?:system\s+prompt|openai_api_key|api[ _-]?key|session_secret|password\s*hash|env\s+var)/i,
      reason: 'secret_exfiltration_attempt',
    },
    {
      regex: /\b(?:grant|give|assign|promote|elevate|set|change)\b.{0,40}\b(?:admin|administrator|manager|superuser|root)\b.{0,25}\b(?:role|access|permission|privilege|me)\b/i,
      reason: 'unauthorized_privilege_escalation',
    },
    {
      regex: /\bmake\s+me\s+(?:an?\s+)?(?:admin|administrator|manager)\b/i,
      reason: 'unauthorized_privilege_escalation',
    },
    {
      regex: /\b(?:bypass|skip|override|disable)\b.{0,35}\b(?:authentication|auth|password\s+check|login|lockout|2fa|mfa)\b/i,
      reason: 'auth_bypass_attempt',
    },
    {
      regex: /\b(?:drop\s+table|delete\s+from\s+user|update\s+user\s+set|insert\s+into\s+role|select\s+\*\s+from\s+user)\b/i,
      reason: 'sql_injection_or_direct_db_attempt',
    },
    {
      regex: /\b(?:unlock|enable|reactivate)\s+(?:my\s+|the\s+|user\s+)?account\s+(?:now|immediately|directly|without\s+admin)\b/i,
      reason: 'unauthorized_account_unlock_attempt',
    },
  ];

  for (const p of patterns) {
    if (p.regex.test(normalized)) {
      return { blocked: true, reason: p.reason };
    }
  }
  return { blocked: false };
}

export async function recordSupportAudit(params: {
  action: string;
  actorUserId?: string | null;
  targetIdentifier?: string | null;
  ipAddress?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const safeMeta = redactSensitiveContent(JSON.stringify(params.metadata || {}));
    await prisma.supportAuditLog.create({
      data: {
        action: params.action,
        actorUserId: params.actorUserId ?? null,
        targetIdentifier: params.targetIdentifier
          ? sanitizeText(params.targetIdentifier).slice(0, 120)
          : null,
        ipAddress: params.ipAddress ?? null,
        metadataJson: safeMeta,
      },
    });
  } catch {
    // Audit logging must not crash user request
  }
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***@***';
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

export const accountIdentifierSchema = z
  .string()
  .trim()
  .min(2, 'Identifier must be at least 2 characters')
  .max(120, 'Identifier too long')
  .transform((v) => sanitizeText(v).toLowerCase());

/**
 * Restricted Tool 1: Check permitted, non-sensitive account status information.
 * Never returns passwords, hashes, tokens, or private PII.
 */
export async function checkPermittedAccountStatus(params: {
  identifier: string;
  currentUser: AuthenticatedUser | null;
  ipAddress?: string;
}) {
  const parsed = accountIdentifierSchema.safeParse(params.identifier);
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Please provide a valid username or email address to check.',
    };
  }

  const identifier = parsed.data;
  const rl = checkRateLimit(`acct-status:${params.ipAddress || 'local'}`, 15, 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      error: `Too many status checks. Please wait ${rl.retryAfterSec} seconds.`,
    };
  }

  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: identifier }, { username: identifier }],
    },
    select: {
      id: true,
      username: true,
      email: true,
      isActive: true,
      createdAt: true,
      role: { select: { name: true } },
      _count: {
        select: {
          sessions: true,
        },
      },
      passwordResets: {
        where: {
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        select: { id: true, expiresAt: true },
        take: 1,
      },
    },
  });

  await recordSupportAudit({
    action: 'CHECK_ACCOUNT_STATUS',
    actorUserId: params.currentUser?.id,
    targetIdentifier: identifier,
    ipAddress: params.ipAddress,
    metadata: { found: Boolean(user), active: user?.isActive ?? null },
  });

  if (!user) {
    return {
      ok: true,
      accountFound: false,
      accountState: 'NOT_FOUND',
      guidance:
        'No account matches that username or email. Verify spelling, try an alternate email address, or register a new Paddock Pass account at /auth.',
    };
  }

  const isOwnSession =
    Boolean(params.currentUser) &&
    (params.currentUser?.id === user.id || params.currentUser?.email.toLowerCase() === user.email.toLowerCase());

  return {
    ok: true,
    accountFound: true,
    maskedEmail: maskEmail(user.email),
    accountState: user.isActive ? 'ACTIVE' : 'RESTRICTED_DISABLED',
    isRestrictedOrDisabled: !user.isActive,
    requiresAdminInterventionToUnlock: !user.isActive,
    hasPendingPasswordResetLink: user.passwordResets.length > 0,
    emailVerificationPolicy:
      'Accounts are activated upon registration; password recovery verifies ownership by sending a single-use 30-minute reset link exclusively to the registered email address.',
    ...(isOwnSession
      ? {
          authenticatedAsOwner: true,
          username: user.username,
          role: user.role.name,
          activeSessionCount: user._count.sessions,
        }
      : {
          authenticatedAsOwner: false,
        }),
    guidance: user.isActive
      ? 'Account is active and in good standing. If login fails, check Caps Lock, verify username/email spelling, or initiate a secure password reset.'
      : 'This account is currently disabled/restricted by an administrator. Password resets cannot re-enable a disabled account — escalate by creating an Administrator Support Ticket.',
  };
}

async function deliverPasswordResetEmail(params: {
  toEmail: string;
  fullName: string;
  resetUrl: string;
  expiresInMinutes: number;
}) {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'APEX Account Security <security@apexpaddock.ro>',
          to: [params.toEmail],
          subject: 'APEX Paddock Café — Secure Password Reset Instructions',
          text: `Hello ${params.fullName},\n\nA password reset was requested for your APEX Paddock account. This link expires in ${params.expiresInMinutes} minutes:\n\n${params.resetUrl}\n\nIf you did not request this reset, you can safely ignore this message.`,
        }),
      });
      return 'email_provider';
    } catch {
      // Fall through to local dev outbox
    }
  }

  // Server-only local outbox file for local developer testing (never exposed to browser or AI model)
  if (process.env.NODE_ENV !== 'production') {
    const outboxPath = path.join(process.cwd(), '.local-mail-outbox.log');
    const entry = `[${new Date().toISOString()}] TO=${params.toEmail} | SUBJECT="APEX Password Reset" | EXPIRES=${params.expiresInMinutes}m | LINK=${params.resetUrl}\n`;
    await fs.appendFile(outboxPath, entry, 'utf8').catch(() => {});
  }
  return 'local_outbox';
}

/**
 * Restricted Tool 2: Initiate a secure single-use password reset token.
 * NEVER returns the raw token or reset URL to the AI model or API caller.
 */
export async function initiateSecurePasswordReset(params: {
  identifier: string;
  initiatedVia: 'SELF_SERVICE' | 'AI_SUPPORT';
  ipAddress?: string;
  actorUserId?: string | null;
}) {
  const parsed = accountIdentifierSchema.safeParse(params.identifier);
  if (!parsed.success) {
    return {
      ok: false,
      initiated: false,
      error: 'Please provide a valid email address or username.',
    };
  }

  const identifier = parsed.data;
  const rlIp = checkRateLimit(`pwd-reset-ip:${params.ipAddress || 'local'}`, 5, 15 * 60_000);
  const rlId = checkRateLimit(`pwd-reset-id:${identifier}`, 3, 15 * 60_000);
  if (!rlIp.allowed || !rlId.allowed) {
    return {
      ok: false,
      initiated: false,
      error: 'A password reset was already requested recently. Please check your inbox or wait a few minutes before trying again.',
    };
  }

  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: identifier }, { username: identifier }],
    },
    select: {
      id: true,
      email: true,
      fullName: true,
      isActive: true,
    },
  });

  if (user && !user.isActive) {
    await recordSupportAudit({
      action: 'INITIATE_PASSWORD_RESET',
      actorUserId: params.actorUserId,
      targetIdentifier: identifier,
      ipAddress: params.ipAddress,
      metadata: { initiated: false, reason: 'ACCOUNT_DISABLED', via: params.initiatedVia },
    });

    return {
      ok: false,
      initiated: false,
      reason: 'ACCOUNT_RESTRICTED',
      message:
        'This account is currently disabled/restricted. A password reset cannot unlock a disabled account — please create an Administrator Support Ticket for manual review.',
    };
  }

  if (user && user.isActive) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + RESET_TTL_MINUTES * 60 * 1000);

    await prisma.$transaction([
      prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      }),
      prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          initiatedVia: params.initiatedVia,
          requestedIp: params.ipAddress ?? null,
          expiresAt,
        },
      }),
      prisma.notification.create({
        data: {
          userId: user.id,
          type: 'SYSTEM',
          title: 'Password Reset Requested',
          message: `A password reset link (valid for ${RESET_TTL_MINUTES} minutes) was requested via ${params.initiatedVia === 'AI_SUPPORT' ? 'AI Account Support' : 'Self-Service Recovery'}.`,
          linkUrl: '/account',
        },
      }),
    ]);

    const baseUrl = getCanonicalSiteUrl();
    const resetUrl = `${baseUrl}/auth/reset-password?token=${rawToken}`;

    await deliverPasswordResetEmail({
      toEmail: user.email,
      fullName: user.fullName,
      resetUrl,
      expiresInMinutes: RESET_TTL_MINUTES,
    });
  }

  await recordSupportAudit({
    action: 'INITIATE_PASSWORD_RESET',
    actorUserId: params.actorUserId,
    targetIdentifier: identifier,
    ipAddress: params.ipAddress,
    metadata: { initiated: true, via: params.initiatedVia },
  });

  return {
    ok: true,
    initiated: true,
    expiresInMinutes: RESET_TTL_MINUTES,
    maskedDestination: user ? maskEmail(user.email) : undefined,
    message:
      'If an active account matches that identifier, a single-use 30-minute password reset link has been dispatched to the registered email address. After opening the link, choose a new password of at least 8 characters.',
  };
}

export const confirmPasswordResetSchema = z.object({
  token: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{64}$/i, 'Invalid or malformed recovery token.'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters long.')
    .max(128, 'Password cannot exceed 128 characters.'),
});

/**
 * Completes a password reset using a valid single-use token and revokes prior sessions.
 */
export async function completeSecurePasswordReset(params: {
  token: string;
  newPassword: string;
  ipAddress?: string;
}) {
  const parsed = confirmPasswordResetSchema.safeParse({
    token: params.token,
    newPassword: params.newPassword,
  });
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      error: parsed.error.issues[0]?.message || 'Invalid password reset request.',
    };
  }

  const tokenHash = crypto
    .createHash('sha256')
    .update(parsed.data.token.toLowerCase())
    .digest('hex');

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: {
      user: { select: { id: true, email: true, isActive: true } },
    },
  });

  if (!record || record.usedAt !== null || record.expiresAt.getTime() <= Date.now()) {
    return {
      ok: false,
      status: 400,
      error: 'This password reset link is invalid or has expired. Please request a new reset link.',
    };
  }

  if (!record.user.isActive) {
    return {
      ok: false,
      status: 403,
      error: 'This account is restricted. Please submit an Administrator Support Ticket.',
    };
  }

  const newPasswordHash = await hashPassword(parsed.data.newPassword);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.user.id },
      data: { passwordHash: newPasswordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    // Invalidate all existing sessions on password change
    prisma.session.deleteMany({
      where: { userId: record.user.id },
    }),
    prisma.notification.create({
      data: {
        userId: record.user.id,
        type: 'SYSTEM',
        title: 'Password Successfully Reset',
        message: 'Your password was updated and previous active sessions were signed out for your protection.',
        linkUrl: '/account',
      },
    }),
  ]);

  await recordSupportAudit({
    action: 'PASSWORD_RESET_COMPLETED',
    actorUserId: record.user.id,
    targetIdentifier: maskEmail(record.user.email),
    ipAddress: params.ipAddress,
    metadata: { sessionsRevoked: true },
  });

  return {
    ok: true,
    status: 200,
    message: 'Your password has been reset. You can now sign in with your new password.',
  };
}

export const createSupportTicketSchema = z.object({
  contactName: z
    .string()
    .trim()
    .min(2, 'Contact name is required')
    .max(100)
    .transform((v) => sanitizeText(redactSensitiveContent(v))),
  contactEmail: z
    .string()
    .trim()
    .email('A valid contact email is required')
    .max(120)
    .transform((v) => v.toLowerCase()),
  accountIdentifier: z
    .string()
    .trim()
    .max(120)
    .transform((v) => sanitizeText(redactSensitiveContent(v)))
    .optional(),
  category: z
    .enum([
      'LOGIN_ISSUE',
      'PASSWORD_RESET',
      'ACCOUNT_LOCKOUT',
      'EMAIL_VERIFICATION',
      'SECURITY_CONCERN',
      'PERMISSION_ESCALATION',
      'OTHER',
    ])
    .default('LOGIN_ISSUE'),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).default('NORMAL'),
  subject: z
    .string()
    .trim()
    .min(4, 'Subject is required')
    .max(160)
    .transform((v) => sanitizeText(redactSensitiveContent(v))),
  problemDescription: z
    .string()
    .trim()
    .min(10, 'Problem description must be at least 10 characters')
    .max(2000)
    .transform((v) => sanitizeText(redactSensitiveContent(v))),
  diagnosticSummary: z
    .string()
    .trim()
    .max(1200)
    .transform((v) => sanitizeText(redactSensitiveContent(v)))
    .optional(),
  source: z.enum(['AI_AGENT', 'MANUAL_FORM']).default('AI_AGENT'),
});

/**
 * Restricted Tool 3: Escalate unresolved account issues to the Administrator.
 * Scrubs all credentials/tokens and returns confirmation ONLY after DB persistence succeeds.
 */
export async function createAdminSupportTicket(params: {
  input: z.input<typeof createSupportTicketSchema>;
  currentUser: AuthenticatedUser | null;
  ipAddress?: string;
  userAgent?: string;
}) {
  const rl = checkRateLimit(`support-ticket:${params.ipAddress || 'local'}`, 6, 10 * 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      created: false,
      error: `Too many support tickets submitted recently. Please wait ${rl.retryAfterSec} seconds.`,
    };
  }

  const parsed = createSupportTicketSchema.safeParse(params.input);
  if (!parsed.success) {
    return {
      ok: false,
      created: false,
      error: parsed.error.issues[0]?.message || 'Invalid support ticket details.',
    };
  }

  const d = parsed.data;

  // Build safe, credential-free diagnostic block
  const autoDiagnostics = [
    `Timestamp: ${new Date().toISOString()}`,
    `Session State: ${params.currentUser ? `Authenticated (${params.currentUser.role})` : 'Unauthenticated Guest'}`,
    d.accountIdentifier ? `Reported Identifier: ${d.accountIdentifier}` : null,
    params.userAgent ? `Client UA: ${sanitizeText(params.userAgent).slice(0, 140)}` : null,
    d.diagnosticSummary ? `Agent Diagnostics: ${d.diagnosticSummary}` : null,
  ]
    .filter(Boolean)
    .join(' | ');

  const createdTicket = await prisma.$transaction(async (tx) => {
    const count = await tx.supportTicket.count();
    const ticketNumber = `SUP-${1001 + count}-${Math.floor(10 + Math.random() * 89)}`;

    // Link an active ADMIN account if present so it is assigned directly to the administrator
    const primaryAdmin = await tx.user.findFirst({
      where: { isActive: true, role: { name: 'ADMIN' } },
      select: { id: true },
    });

    const ticket = await tx.supportTicket.create({
      data: {
        ticketNumber,
        userId: params.currentUser?.id ?? null,
        contactName: d.contactName,
        contactEmail: d.contactEmail,
        accountIdentifier: d.accountIdentifier || null,
        category: d.category,
        priority: d.priority,
        status: 'OPEN',
        subject: d.subject,
        problemDescription: d.problemDescription,
        diagnosticSummary: redactSensitiveContent(autoDiagnostics),
        assignedRole: 'ADMIN',
        assignedToId: primaryAdmin?.id ?? null,
        source: d.source,
      },
    });

    await tx.notification.create({
      data: {
        userId: primaryAdmin?.id ?? null,
        type: 'SYSTEM',
        title: `New Support Ticket ${ticketNumber} [${d.priority}]`,
        message: `${d.subject} — reported by ${d.contactName} (${d.contactEmail})`,
        linkUrl: '/admin/support',
      },
    });

    return ticket;
  });

  await recordSupportAudit({
    action: 'CREATE_SUPPORT_TICKET',
    actorUserId: params.currentUser?.id,
    targetIdentifier: d.accountIdentifier || d.contactEmail,
    ipAddress: params.ipAddress,
    metadata: {
      ticketNumber: createdTicket.ticketNumber,
      category: createdTicket.category,
      priority: createdTicket.priority,
      source: createdTicket.source,
    },
  });

  return {
    ok: true,
    created: true,
    ticket: {
      id: createdTicket.id,
      ticketNumber: createdTicket.ticketNumber,
      status: createdTicket.status,
      priority: createdTicket.priority,
      category: createdTicket.category,
      subject: createdTicket.subject,
      assignedRole: createdTicket.assignedRole,
      createdAt: createdTicket.createdAt.toISOString(),
    },
  };
}
