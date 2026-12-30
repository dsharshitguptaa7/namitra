import { ChevronDown, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface NavGroup {
  label: string;
  items: { label: string; to: string; desc: string }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Faculty & Research',
    items: [
      { label: 'My Faculty Profile', to: '/about', desc: 'Bio, qualifications, philosophy & journey' },
      { label: 'Research & Publications', to: '/research', desc: 'Papers, books, projects & scholars' },
      { label: 'Academic Initiatives', to: '/initiatives', desc: 'Workshops, seminars & pedagogy' },
    ],
  },
  {
    label: 'Teaching & Courses',
    items: [
      { label: 'My Classrooms', to: '/classrooms', desc: 'Subjects, notes & recorded lectures' },
      { label: 'Courses Designed', to: '/courses', desc: 'Syllabi, outcomes & assessments' },
      { label: 'Academic Lecture Series', to: '/lectures', desc: 'Faculty & Student lecture series' },
    ],
  },
  {
    label: 'Knowledge Hub',
    items: [
      { label: 'Student Presentation Gallery', to: '/presentations', desc: 'PPTs, projects & research showcase' },
      { label: 'Living Academic Archive', to: '/archive', desc: 'Searchable multi-year digital archive' },
    ],
  },
  {
    label: 'Community & Legacy',
    items: [
      { label: 'Teaching Legacy Timeline', to: '/batches', desc: 'Interactive batch-by-batch archive' },
      { label: 'Alumni — Where Are They Now?', to: '/alumni', desc: 'Global alumni directory & stories' },
      { label: 'Student Connect', to: '/connect', desc: 'Forums, peer learning & collaboration' },
      { label: 'Mentorship & Career Connect', to: '/mentorship', desc: 'Alumni-to-student guidance' },
      { label: 'Feedback & Testimonials', to: '/testimonials', desc: 'Student & alumni impact stories' },
    ],
  },
];

export function Navbar() {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const location = useLocation();
  const portalLabel = user
    ? `Dashboard (${user.role === 'admin' ? 'Admin' : user.role === 'alumni' ? 'Alumni' : 'Student'})`
    : 'Student / Alumni Portal';

  return (
    <header className="sticky top-0 z-50 border-b border-[#14213D]/10 bg-[#FAF7F2]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-3 group" onClick={() => setMobileOpen(false)}>
          <img
            src="/namitra-logo.svg"
            alt="NAMITRA Logo"
            className="h-10 w-10 rounded-full object-cover shadow-sm transition-transform group-hover:scale-105"
          />
          <div>
            <div className="font-editorial text-xl font-bold tracking-wide text-[#14213D]">
              NAMITRA
            </div>
            <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#8A6A16]">
              Academic Universe
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          <Link
            to="/"
            className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              location.pathname === '/'
                ? 'bg-[#14213D]/8 text-[#14213D]'
                : 'text-[#475569] hover:text-[#14213D]'
            }`}
          >
            Home
          </Link>

          {NAV_GROUPS.map((group) => (
            <div
              key={group.label}
              className="relative"
              onMouseEnter={() => setOpenDropdown(group.label)}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                className="flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium text-[#475569] transition-colors hover:bg-[#14213D]/5 hover:text-[#14213D]"
              >
                {group.label}
                <ChevronDown className="h-3.5 w-3.5 opacity-70" />
              </button>

              {openDropdown === group.label && (
                <div className="absolute left-0 top-full w-72 pt-1.5">
                  <div className="rounded-xl border border-[#14213D]/12 bg-[#FAF7F2] p-2 shadow-xl">
                    {group.items.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setOpenDropdown(null)}
                        className="block rounded-lg px-3 py-2.5 transition-colors hover:bg-[#F3EDE2]"
                      >
                        <div className="text-sm font-semibold text-[#14213D]">{item.label}</div>
                        <div className="text-xs text-[#64748B]">{item.desc}</div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}

          <Link
            to="/impact"
            className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              location.pathname === '/impact'
                ? 'bg-[#14213D]/8 text-[#14213D]'
                : 'text-[#475569] hover:text-[#14213D]'
            }`}
          >
            Impact
          </Link>
        </nav>

        {/* Actions */}
        <div className="hidden items-center gap-3 lg:flex">
          <Link
            to="/portal"
            className="rounded-lg border border-[#14213D] bg-[#14213D] px-4 py-2 text-sm font-semibold text-[#FAF7F2] shadow-sm transition-all hover:bg-[#0C1528]"
          >
            {portalLabel}
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg p-2 text-[#14213D] hover:bg-[#F3EDE2] lg:hidden"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="max-h-[calc(100vh-70px)] overflow-y-auto border-t border-[#14213D]/10 bg-[#FAF7F2] px-4 py-4 shadow-lg lg:hidden">
          <div className="space-y-4">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-semibold text-[#14213D] hover:bg-[#F3EDE2]"
            >
              Home
            </Link>
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="space-y-1">
                <div className="px-3 text-xs font-bold uppercase tracking-wider text-[#8A6A16]">
                  {group.label}
                </div>
                {group.items.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-lg px-3 py-1.5 text-sm text-[#14213D] hover:bg-[#F3EDE2]"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            ))}
            <div className="flex flex-col gap-2 pt-2 border-t border-[#14213D]/10">
              <Link
                to="/impact"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-[#14213D] hover:bg-[#F3EDE2]"
              >
                Impact Dashboard
              </Link>
              <Link
                to="/portal"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg bg-[#14213D] px-4 py-2.5 text-center text-sm font-semibold text-[#FAF7F2]"
              >
                {portalLabel}
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
