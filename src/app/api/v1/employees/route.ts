import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { AuthError, hashPassword, requireAdmin } from '@/lib/auth';
import { employeeCreateSchema, employeeUpdateSchema } from '@/lib/validators';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const locationId = request.nextUrl.searchParams.get('locationId') || undefined;

    const [employees, roles, locations] = await Promise.all([
      prisma.employee.findMany({
        where: locationId ? { locationId } : {},
        include: {
          user: {
            select: {
              id: true,
              username: true,
              email: true,
              fullName: true,
              phone: true,
              isActive: true,
              createdAt: true,
            },
          },
          role: true,
          location: { select: { id: true, name: true, shortName: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.role.findMany({ orderBy: { name: 'asc' } }),
      prisma.location.findMany({
        where: { isActive: true },
        select: { id: true, name: true, shortName: true },
      }),
    ]);

    return NextResponse.json({ employees, roles, locations });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[GET /api/v1/employees]', err);
    return NextResponse.json({ error: 'Failed to load employees.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const raw = await request.json();
    const parsed = employeeCreateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid employee details.' },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email: data.email }, { username: data.username }],
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: 'Username or email is already registered.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(data.password);

    const created = await prisma.$transaction(async (tx) => {
      const role = await tx.role.findUnique({ where: { name: data.roleName } });
      if (!role) throw new Error(`Role ${data.roleName} does not exist.`);

      const count = await tx.employee.count();
      const employeeCode = `EMP-${String(count + 1).padStart(3, '0')}`;

      const user = await tx.user.create({
        data: {
          username: data.username,
          email: data.email,
          passwordHash,
          fullName: data.fullName,
          phone: data.phone ?? null,
          roleId: role.id,
          isActive: true,
        },
      });

      const employee = await tx.employee.create({
        data: {
          employeeCode,
          userId: user.id,
          locationId: data.locationId,
          roleId: role.id,
          jobTitle: data.jobTitle,
          department: data.department,
          shiftNotes: data.shiftNotes ?? null,
          isActive: true,
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              email: true,
              fullName: true,
              phone: true,
              isActive: true,
              createdAt: true,
            },
          },
          role: true,
          location: { select: { id: true, name: true, shortName: true } },
        },
      });

      return employee;
    });

    return NextResponse.json({ employee: created }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : 'Could not create employee.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin();
    const raw = await request.json();
    const id = String(raw.id || '');
    if (!id) {
      return NextResponse.json({ error: 'Employee id is required.' }, { status: 400 });
    }

    const parsed = employeeUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid employee update.' },
        { status: 400 }
      );
    }

    const upd = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.employee.findUnique({ where: { id } });
      if (!existing) throw new Error('Employee not found.');

      let nextRoleId = existing.roleId;
      if (upd.roleName) {
        const role = await tx.role.findUnique({ where: { name: upd.roleName } });
        if (!role) throw new Error('Invalid role.');
        nextRoleId = role.id;
      }

      if (upd.isActive !== undefined || nextRoleId !== existing.roleId) {
        await tx.user.update({
          where: { id: existing.userId },
          data: {
            roleId: nextRoleId,
            ...(upd.isActive !== undefined ? { isActive: upd.isActive } : {}),
          },
        });

        if (upd.isActive === false) {
          // Immediately revoke active sessions when disabling an employee account
          await tx.session.deleteMany({ where: { userId: existing.userId } });
        }
      }

      return tx.employee.update({
        where: { id },
        data: {
          roleId: nextRoleId,
          ...(upd.locationId ? { locationId: upd.locationId } : {}),
          ...(upd.jobTitle ? { jobTitle: upd.jobTitle } : {}),
          ...(upd.department ? { department: upd.department } : {}),
          ...(upd.shiftNotes !== undefined ? { shiftNotes: upd.shiftNotes ?? null } : {}),
          ...(upd.isActive !== undefined ? { isActive: upd.isActive } : {}),
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              email: true,
              fullName: true,
              phone: true,
              isActive: true,
              createdAt: true,
            },
          },
          role: true,
          location: { select: { id: true, name: true, shortName: true } },
        },
      });
    });

    return NextResponse.json({ employee: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : 'Failed to update employee.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
