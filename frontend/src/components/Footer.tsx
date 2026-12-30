import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-[#14213D]/15 bg-[#0C1528] text-[#FAF7F2]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/namitra-logo.svg"
                alt="NAMITRA Logo"
                className="h-11 w-11 rounded-full object-cover border border-[#C59B27]/40 shadow-sm"
              />
              <div>
                <div className="font-editorial text-2xl font-bold tracking-wide text-white">
                  NAMITRA
                </div>
                <div className="text-xs uppercase tracking-[0.2em] text-[#DFC06B]">
                  Beyond Teaching — My Academic Universe
                </div>
              </div>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-slate-300">
              A Faculty Portfolio That Does Not Just Showcase a Teacher, But Connects Generations of Learners.
            </p>
            <p className="text-sm italic text-[#DFC06B]">
              “विद्या ददाति विनयं — शिक्षा केवल ज्ञान नहीं, पीढ़ियों को जोड़ने का सेतु है।”
            </p>
          </div>

          <div>
            <h4 className="font-editorial text-lg font-semibold text-white mb-3">
              Academic Pillars
            </h4>
            <ul className="space-y-2 text-sm text-slate-300">
              <li><Link to="/about" className="hover:text-[#DFC06B]">My Faculty Profile</Link></li>
              <li><Link to="/classrooms" className="hover:text-[#DFC06B]">My Classrooms</Link></li>
              <li><Link to="/courses" className="hover:text-[#DFC06B]">Courses Designed</Link></li>
              <li><Link to="/lectures" className="hover:text-[#DFC06B]">Academic Lecture Series</Link></li>
              <li><Link to="/research" className="hover:text-[#DFC06B]">Research & Publications</Link></li>
              <li><Link to="/initiatives" className="hover:text-[#DFC06B]">Academic Initiatives</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-editorial text-lg font-semibold text-white mb-3">
              Generations Connected
            </h4>
            <ul className="space-y-2 text-sm text-slate-300">
              <li><Link to="/batches" className="hover:text-[#DFC06B]">Batch Timeline (Legacy)</Link></li>
              <li><Link to="/presentations" className="hover:text-[#DFC06B]">Student Knowledge Hub</Link></li>
              <li><Link to="/alumni" className="hover:text-[#DFC06B]">Where Are They Now?</Link></li>
              <li><Link to="/connect" className="hover:text-[#DFC06B]">Student Connect</Link></li>
              <li><Link to="/mentorship" className="hover:text-[#DFC06B]">Mentorship & Career Connect</Link></li>
              <li><Link to="/archive" className="hover:text-[#DFC06B]">Living Academic Archive</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 md:flex-row">
          <div>
            © {new Date().getFullYear()} NAMITRA — Prof. Namita Tiwari. Teaching • Learning • Research • Connections • Impact.
          </div>
          <div className="text-center md:text-right">
            A humble token of gratitude — crafted by{' '}
            <span className="font-semibold text-[#DFC06B]">Harshit Gupta</span>{' '}
            <span className="text-slate-300">(M.Sc. Mathematics with AI &amp; DS, 2025–27)</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
