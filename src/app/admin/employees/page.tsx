'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, UserCheck, UserPlus, UserX } from 'lucide-react';
import { useLocation } from '@/context/LocationContext';

export default function AdminEmployeesPage() {
  const { activeLocationId } = useLocation();
  const [employees, setEmployees] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Create Employee Form
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [roleName, setRoleName] = useState<'ADMIN' | 'MANAGER' | 'KITCHEN' | 'STAFF'>('KITCHEN');
  const [empLocationId, setEmpLocationId] = useState('');
  const [jobTitle, setJobTitle] = useState('Specialty Barista');
  const [department, setDepartment] = useState<'MANAGEMENT' | 'BARISTA' | 'KITCHEN' | 'FLOOR'>('BARISTA');

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/employees', { cache: 'no-store' });
      const data = await res.json();
      setEmployees(data.employees || []);
      setLocations(data.locations || []);
      if (!empLocationId && (activeLocationId || data.locations?.[0]?.id)) {
        setEmpLocationId(activeLocationId || data.locations[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [activeLocationId]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch('/api/v1/employees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName,
        username,
        email,
        phone,
        password,
        roleName,
        locationId: empLocationId,
        jobTitle,
        department,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setFeedback(`Created employee account for ${fullName} (@${username}) with role ${roleName}.`);
      setFullName('');
      setUsername('');
      setEmail('');
      setPassword('');
      setShowCreate(false);
      await loadEmployees();
    } else {
      setFeedback(data.error || 'Could not create employee.');
    }
  };

  const handleUpdateEmployee = async (id: string, body: Record<string, unknown>) => {
    await fetch('/api/v1/employees', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...body }),
    });
    await loadEmployees();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-zinc-900/90 border border-white/10 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-orbitron text-2xl font-black uppercase">
            Employees &amp; Role Access Control
          </h1>
          <p className="text-xs text-white/60 mt-1">
            Create staff accounts, assign roles &amp; locations, and disable accounts with immediate session revocation.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="px-4 py-2.5 rounded-xl bg-racing-red hover:bg-red-700 text-white font-orbitron text-xs font-bold uppercase flex items-center gap-2 cursor-pointer"
        >
          <UserPlus size={15} />
          <span>+ Create Employee Account</span>
        </button>
      </div>

      {feedback && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 size={15} />
          <span>{feedback}</span>
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreateEmployee}
          className="rounded-3xl bg-zinc-900 border border-racing-red/40 p-6 space-y-4"
        >
          <h2 className="font-orbitron text-base font-bold uppercase">New Staff Account</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label htmlFor="emp-fn" className="block text-xs uppercase text-white/70 mb-1">Full Name *</label>
              <input
                id="emp-fn"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="emp-un" className="block text-xs uppercase text-white/70 mb-1">Username *</label>
              <input
                id="emp-un"
                type="text"
                required
                minLength={3}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="emp-em" className="block text-xs uppercase text-white/70 mb-1">Email *</label>
              <input
                id="emp-em"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="emp-pw" className="block text-xs uppercase text-white/70 mb-1">Password (min 8 chars) *</label>
              <input
                id="emp-pw"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="emp-role" className="block text-xs uppercase text-white/70 mb-1">Security Role *</label>
              <select
                id="emp-role"
                value={roleName}
                onChange={(e) => setRoleName(e.target.value as any)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              >
                <option value="KITCHEN">KITCHEN (Barista &amp; Kitchen Pass)</option>
                <option value="STAFF">STAFF (Floor Host &amp; POS)</option>
                <option value="MANAGER">MANAGER (Location Operations)</option>
                <option value="ADMIN">ADMIN (Full Multi-Location)</option>
              </select>
            </div>
            <div>
              <label htmlFor="emp-loc" className="block text-xs uppercase text-white/70 mb-1">Assigned Location *</label>
              <select
                id="emp-loc"
                value={empLocationId}
                onChange={(e) => setEmpLocationId(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="emp-dept" className="block text-xs uppercase text-white/70 mb-1">Department</label>
              <select
                id="emp-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value as any)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              >
                <option value="BARISTA">BARISTA</option>
                <option value="KITCHEN">KITCHEN</option>
                <option value="FLOOR">FLOOR</option>
                <option value="MANAGEMENT">MANAGEMENT</option>
              </select>
            </div>
            <div>
              <label htmlFor="emp-title" className="block text-xs uppercase text-white/70 mb-1">Job Title *</label>
              <input
                id="emp-title"
                type="text"
                required
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="emp-ph" className="block text-xs uppercase text-white/70 mb-1">Phone</label>
              <input
                id="emp-ph"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-sm text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-racing-red text-white font-orbitron text-xs font-bold uppercase cursor-pointer"
          >
            Create Employee
          </button>
        </form>
      )}

      <div
        tabIndex={0}
        role="region"
        aria-label="Employees directory"
        className="overflow-x-auto rounded-3xl bg-zinc-900/85 border border-white/10"
      >
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-black/60 font-orbitron text-[10px] uppercase tracking-wider text-white/65">
            <tr>
              <th className="py-3.5 px-4">Code / Staff</th>
              <th className="py-3.5 px-4">Job Title</th>
              <th className="py-3.5 px-4">Location</th>
              <th className="py-3.5 px-4">Role</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4">Toggle Access</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-white/50">
                  Loading staff directory...
                </td>
              </tr>
            ) : (
              employees.map((emp) => (
                <tr key={emp.id} className="hover:bg-white/5">
                  <th className="py-3.5 px-4">
                    <div className="font-semibold text-white">{emp.user?.fullName}</div>
                    <div className="font-mono text-[11px] text-white/50">
                      {emp.employeeCode} • @{emp.user?.username} • {emp.user?.email}
                    </div>
                  </th>
                  <td className="py-3.5 px-4">
                    <div>{emp.jobTitle}</div>
                    <div className="font-mono text-[10px] text-white/45">{emp.department}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      aria-label={`Assign location for ${emp.user?.fullName}`}
                      value={emp.locationId}
                      onChange={(e) => handleUpdateEmployee(emp.id, { locationId: e.target.value })}
                      className="px-2.5 py-1.5 rounded-lg bg-black/70 border border-white/15 text-xs text-white"
                    >
                      {locations.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.shortName}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      aria-label={`Assign role for ${emp.user?.fullName}`}
                      value={emp.role?.name}
                      onChange={(e) => handleUpdateEmployee(emp.id, { roleName: e.target.value })}
                      className="px-2.5 py-1.5 rounded-lg bg-black/70 border border-white/15 text-xs font-orbitron uppercase text-white"
                    >
                      {['ADMIN', 'MANAGER', 'KITCHEN', 'STAFF'].map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-orbitron text-[10px] font-bold uppercase ${
                        emp.isActive && emp.user?.isActive
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-red-500/20 text-red-300'
                      }`}
                    >
                      {emp.isActive && emp.user?.isActive ? 'ACTIVE' : 'DISABLED'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateEmployee(emp.id, {
                          isActive: !(emp.isActive && emp.user?.isActive),
                        })
                      }
                      className={`px-3 py-1.5 rounded-lg font-orbitron text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer ${
                        emp.isActive && emp.user?.isActive
                          ? 'bg-red-500/20 text-red-300 hover:bg-red-500/30'
                          : 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                      }`}
                    >
                      {emp.isActive && emp.user?.isActive ? (
                        <>
                          <UserX size={12} /> Disable
                        </>
                      ) : (
                        <>
                          <UserCheck size={12} /> Enable
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
