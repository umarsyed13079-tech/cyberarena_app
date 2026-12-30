import { type FormEvent, useEffect, useState } from 'react';
import { Building2, Calendar, Plus, Trash2, Users } from 'lucide-react';
import {
  createAcademicYear,
  createCampusClass,
  createDepartment,
  deleteDepartment,
  fetchAcademicYears,
  fetchCampusClasses,
  fetchDepartments,
} from './campusService';
import type {
  AcademicYearRecord,
  CampusClassRecord,
  CampusMembership,
  DepartmentRecord,
} from './types';

interface CampusClassesPageProps {
  membership: CampusMembership;
}

export function CampusClassesPage({ membership }: CampusClassesPageProps) {
  const isApproved = membership.institution.verificationStatus === 'approved';
  const isAdmin = membership.role === 'college_admin';

  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [years, setYears] = useState<AcademicYearRecord[]>([]);
  const [classes, setClasses] = useState<CampusClassRecord[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [yearLabel, setYearLabel] = useState('');
  const [className, setClassName] = useState('');
  const [classSection, setClassSection] = useState('A');
  const [classGroup, setClassGroup] = useState('');
  const [classDeptId, setClassDeptId] = useState('');
  const [classYearId, setClassYearId] = useState('');

  const loadAll = async () => {
    if (!isApproved) return;
    const [dRes, yRes, cRes] = await Promise.all([
      fetchDepartments(membership.institutionId),
      fetchAcademicYears(membership.institutionId),
      fetchCampusClasses(membership.institutionId),
    ]);
    if (dRes.ok) setDepartments(dRes.data ?? []);
    if (yRes.ok) setYears(yRes.data ?? []);
    if (cRes.ok) setClasses(cRes.data ?? []);
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [membership.institutionId, isApproved]);

  const handleAddDept = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await createDepartment(membership.institutionId, {
      name: deptName,
      code: deptCode,
      description: '',
    });
    if (!res.ok) {
      setMsg(res.error ?? 'Could not add department.');
      return;
    }
    setDeptName('');
    setDeptCode('');
    await loadAll();
  };

  const handleAddYear = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await createAcademicYear(membership.institutionId, {
      label: yearLabel,
      startsOn: '',
      endsOn: '',
      isCurrent: years.length === 0,
    });
    if (!res.ok) {
      setMsg(res.error ?? 'Could not add academic year.');
      return;
    }
    setYearLabel('');
    await loadAll();
  };

  const handleAddClass = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await createCampusClass(membership.institutionId, {
      name: className,
      section: classSection,
      groupLabel: classGroup,
      description: '',
      departmentId: classDeptId || null,
      academicYearId: classYearId || null,
    });
    if (!res.ok) {
      setMsg(res.error ?? 'Could not create class.');
      return;
    }
    setClassName('');
    setClassGroup('');
    await loadAll();
  };

  const deptById = new Map(departments.map((d) => [d.id, d.name]));
  const yearById = new Map(years.map((y) => [y.id, y.label]));

  return (
    <div className="space-y-6 pb-12">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-300">
          {membership.institution.name}
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
          Departments, Academic Years & Classes
        </h1>
      </div>

      {msg && (
        <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {msg}
        </div>
      )}

      {isAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Departments */}
          <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5 space-y-4">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              <Building2 className="h-4 w-4 text-cyan-300" aria-hidden="true" />
              <span>Departments</span>
            </h2>
            <form onSubmit={(e) => void handleAddDept(e)} className="flex flex-wrap gap-2">
              <input
                required
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                placeholder="Computer Science"
                className="flex-1 min-w-[140px] rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
              />
              <input
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value)}
                placeholder="CS"
                className="w-20 rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white uppercase"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-cyan-400 px-3.5 py-2 text-xs font-semibold text-[#040812] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </form>
            <ul className="space-y-2">
              {departments.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3.5 py-2 text-xs"
                >
                  <span className="text-white font-medium">
                    {d.name} {d.code ? <span className="text-cyan-300">({d.code})</span> : null}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteDepartment(d.id);
                      await loadAll();
                    }}
                    className="text-slate-400 hover:text-rose-300 cursor-pointer"
                    aria-label={`Delete ${d.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {/* Academic Years */}
          <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5 space-y-4">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              <Calendar className="h-4 w-4 text-cyan-300" aria-hidden="true" />
              <span>Academic Years</span>
            </h2>
            <form onSubmit={(e) => void handleAddYear(e)} className="flex gap-2">
              <input
                required
                value={yearLabel}
                onChange={(e) => setYearLabel(e.target.value)}
                placeholder="2026-2027"
                className="flex-1 rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-cyan-400 px-3.5 py-2 text-xs font-semibold text-[#040812] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </form>
            <ul className="space-y-2">
              {years.map((y) => (
                <li
                  key={y.id}
                  className="flex items-center justify-between rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3.5 py-2 text-xs"
                >
                  <span className="text-white font-medium">{y.label}</span>
                  {y.isCurrent && (
                    <span className="text-[11px] font-semibold text-emerald-300">Current</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* Create Class Form */}
      {isAdmin && (
        <section className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5">
          <h2 className="text-sm font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
            Create Class / Section / Group
          </h2>
          <form onSubmit={(e) => void handleAddClass(e)} className="mt-4 grid grid-cols-1 md:grid-cols-6 gap-3">
            <input
              required
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              placeholder="Network Defense 101"
              className="md:col-span-2 rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
            />
            <input
              value={classSection}
              onChange={(e) => setClassSection(e.target.value)}
              placeholder="Section A"
              className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
            />
            <input
              value={classGroup}
              onChange={(e) => setClassGroup(e.target.value)}
              placeholder="Group (opt)"
              className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
            />
            <select
              value={classDeptId}
              onChange={(e) => setClassDeptId(e.target.value)}
              className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
            >
              <option value="">Department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <select
              value={classYearId}
              onChange={(e) => setClassYearId(e.target.value)}
              className="rounded-xl border border-[#1c2e4d] bg-[#080e1b] px-3 py-2 text-xs text-white"
            >
              <option value="">Academic Year</option>
              {years.map((y) => (
                <option key={y.id} value={y.id}>{y.label}</option>
              ))}
            </select>
            <button
              type="submit"
              className="md:col-span-6 justify-self-start rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2 text-xs font-semibold text-[#040812] cursor-pointer"
            >
              Create Class
            </button>
          </form>
        </section>
      )}

      {/* Class Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {classes.length === 0 ? (
          <p className="text-xs text-slate-400">No classes created or assigned yet.</p>
        ) : (
          classes.map((cls) => (
            <div key={cls.id} className="rounded-2xl border border-[#1c2e4d] bg-[#0b1424] p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                    {cls.name}
                  </h3>
                  <p className="text-xs text-cyan-300">
                    Section {cls.section}{cls.groupLabel ? ` · ${cls.groupLabel}` : ''}
                  </p>
                </div>
                <span className="text-[11px] text-slate-400">
                  {cls.academicYearId ? (yearById.get(cls.academicYearId) ?? '') : ''}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Department: <strong className="text-slate-200">{cls.departmentId ? (deptById.get(cls.departmentId) ?? '—') : 'General'}</strong>
              </p>
              <div className="flex items-center gap-4 pt-2 border-t border-[#1c2e4d] text-xs text-slate-300 tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                  {cls.studentIds.length} students
                </span>
                <span>{cls.teacherIds.length} teachers</span>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
