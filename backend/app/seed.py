import asyncio
from sqlalchemy import select
from app.database import AsyncSessionLocal, engine
from app.models import (
    AlumniProfile,
    Batch,
    ClassroomResource,
    Course,
    FacultyProfile,
    ImpactMetric,
    Initiative,
    LectureSeries,
    Presentation,
    Publication,
    Testimonial,
    User,
)
from app.services.auth import hash_password


async def seed_database() -> None:
    if AsyncSessionLocal is None:
        raise RuntimeError('DATABASE_URL is not configured')

    async with AsyncSessionLocal() as db:
        # 1. Faculty Profile
        existing_profile = await db.scalar(select(FacultyProfile))
        if not existing_profile:
            db.add(
                FacultyProfile(
                    brand='NAMITRA',
                    name='Prof. Namita Tiwari',
                    title='Professor of Cryptography & Mathematics',
                    tagline='Beyond the Classroom, Building Connections for Life.',
                    hindi_motto='विद्या ददाति विनयं — शिक्षा केवल ज्ञान नहीं, पीढ़ियों को जोड़ने का सेतु है।',
                    subtitle='A Faculty Portfolio That Does Not Just Showcase a Teacher, But Connects Generations of Learners.',
                    short_bio=(
                        'Dedicated to making abstract algebra, number theory, and modern cryptography '
                        'intuitive, rigorous, and deeply connected to real-world security and lifelong mentorship.'
                    ),
                    philosophy=(
                        'Every theorem has a story, and every student carries a unique proof waiting to be discovered. '
                        'My classroom is not bounded by semester dates—it is a lifelong academic universe where past, '
                        'present, and future learners collaborate.'
                    ),
                    years_experience='14+ yrs',
                    qualifications=[
                        'Ph.D. in Mathematics (Algebraic Cryptography & Lattice-Based Systems)',
                        'M.Sc. in Pure Mathematics (Gold Medalist)',
                        'B.Sc. (Hons.) Mathematics',
                    ],
                    research_interests=[
                        'Post-Quantum & Lattice-Based Cryptography',
                        'Elliptic Curve Cryptography (ECC)',
                        'Zero-Knowledge Proofs & Homomorphic Encryption',
                        'Algebraic Number Theory & Finite Fields',
                        'Mathematics Pedagogy & Visual Proof Design',
                    ],
                    achievements=[
                        '14+ Years of Teaching & Research Excellence in Cryptography & Mathematics',
                        'Guided 45+ M.Sc. Dissertations & 6 Doctoral Research Scholars',
                        'Principal Investigator on Post-Quantum Cryptographic Protocols',
                        'Recipient of Excellence in Innovative Teaching Award',
                    ],
                )
            )

        # 2. Faculty Admin User
        admin_email = 'namita.tiwari@namitra.edu'
        existing_admin = await db.scalar(select(User).where(User.email == admin_email))
        if not existing_admin:
            db.add(
                User(
                    email=admin_email,
                    password_hash=hash_password('Namitra@2026'),
                    full_name='Prof. Namita Tiwari',
                    role='admin',
                    bio='Faculty Admin & Founder of NAMITRA Academic Universe.',
                    interests=['Cryptography', 'Mathematics', 'Mentorship'],
                    consent_public=True,
                )
            )

        # 3. Impact Metrics
        if not await db.scalar(select(ImpactMetric)):
            db.add_all([
                ImpactMetric(label='Total Students Taught', value='1,450+', detail='Across UG, PG & Doctoral cohorts', sort_order=1),
                ImpactMetric(label='Teaching Batches', value='12', detail='2014–15 through 2025–26', sort_order=2),
                ImpactMetric(label='Subjects Taught', value='16', detail='Algebra, Number Theory & Cryptography', sort_order=3),
                ImpactMetric(label='Courses Developed', value='8', detail='Original syllabi & lab modules', sort_order=4),
                ImpactMetric(label='Alumni Connected', value='620+', detail='Across industry, R&D & academia', sort_order=5),
                ImpactMetric(label='Student Presentations', value='310+', detail='Archived in Knowledge Hub', sort_order=6),
                ImpactMetric(label='Academic Initiatives', value='28', detail='Workshops, seminars & peer circles', sort_order=7),
            ])

        # 4. Batches
        if not await db.scalar(select(Batch)):
            db.add_all([
                Batch(slug='2018-19', label='2018–19 Batch', program='M.Sc. Mathematics & Computing', start_year=2018, end_year=2019, students_count=48, highlight='First cohort to launch the Peer Number Theory Seminar Series.', top_presentation='RSA Variants & Side-Channel Timing Mitigations', alumni_sample='Ananya Verma (Lead Security Architect, FinCrypt)'),
                Batch(slug='2019-20', label='2019–20 Batch', program='M.Sc. Mathematics & Computing', start_year=2019, end_year=2020, students_count=52, highlight='Transitioned seamlessly to virtual proof-writing workshops.', top_presentation='Elliptic Curve Diffie-Hellman on Constrained Devices', alumni_sample='Rohan Kulkarni (Ph.D. Scholar, IIT Bombay)'),
                Batch(slug='2020-21', label='2020–21 Batch', program='M.Sc. Cryptography Specialization', start_year=2020, end_year=2021, students_count=55, highlight='Published 6 student-coauthored preprints in finite fields.', top_presentation='Lattice Reduction & LLL Algorithm Visualized', alumni_sample='Meera Nair (Cryptography Researcher, ETH Security Labs)'),
                Batch(slug='2021-22', label='2021–22 Batch', program='M.Sc. Mathematics & Cryptography', start_year=2021, end_year=2022, students_count=58, highlight='Initiated the Student-to-Student Mentorship Circle.', top_presentation='Zero-Knowledge Proofs in Decentralized Identity', alumni_sample='Siddharth Joshi (Quantitative Analyst, Mumbai)'),
                Batch(slug='2022-23', label='2022–23 Batch', program='M.Sc. Mathematics & Computing', start_year=2022, end_year=2023, students_count=60, highlight='Hosted the National Symposium on Post-Quantum Security.', top_presentation='Kyber & Dilithium: NIST PQC Standards Explained', alumni_sample='Priya Deshmukh (Applied Cryptographer, Hyderabad)'),
                Batch(slug='2024-25', label='2024–25 Batch', program='M.Sc. Cryptography & Pure Math', start_year=2024, end_year=2025, students_count=64, highlight='Current senior cohort mentoring incoming 2025–26 learners.', top_presentation='Homomorphic Encryption for Privacy-Preserving ML', alumni_sample='Active Cohort — Preparing Final Dissertations'),
            ])

        # 5. Courses & Classroom Resources
        if not await db.scalar(select(Course)):
            c1 = Course(
                code='MATH-401',
                title='Abstract Algebra & Finite Fields',
                level='M.Sc. Semester I',
                semester='Autumn',
                description='Foundational group, ring, and Galois field theory tailored for cryptographic constructions.',
                objectives=['Master group homomorphisms and Sylow theorems', 'Construct finite fields GF(p^n) from irreducible polynomials'],
                outcomes=['Prove algebraic properties of AES S-box inversions', 'Design finite-field arithmetic routines'],
                syllabus_modules=[{'module': 'Module 1', 'topic': 'Groups, Cosets & Lagrange Theorem'}, {'module': 'Module 2', 'topic': 'Polynomial Rings & Finite Fields'}],
            )
            c2 = Course(
                code='CRYP-502',
                title='Modern Cryptography & Post-Quantum Systems',
                level='M.Sc. Semester III',
                semester='Spring',
                description='Rigorous mathematical foundations of symmetric ciphers, ECC, zero-knowledge proofs, and lattice-based PQC.',
                objectives=['Analyze hardness assumptions (DLP, LWE, SIS)', 'Understand NIST ML-KEM and ML-DSA standards'],
                outcomes=['Implement elliptic curve point addition and LLL reduction', 'Evaluate formal security reductions'],
                syllabus_modules=[{'module': 'Module 1', 'topic': 'Number Theory & Public-Key Foundations'}, {'module': 'Module 2', 'topic': 'Lattice Cryptography & Zero-Knowledge Proofs'}],
            )
            db.add_all([c1, c2])
            await db.flush()
            db.add_all([
                ClassroomResource(
                    course_id=c1.id,
                    batch_label='2024–25',
                    resource_type='notes',
                    title='Galois Fields GF(2^8) & Irreducible Polynomials',
                    description='Annotated lecture notes with worked inversion examples using the Extended Euclidean Algorithm.',
                    formula=r'\mathbb{F}_{2^8} \cong \mathbb{F}_2[x] / (x^8 + x^4 + x^3 + x + 1)',
                ),
                ClassroomResource(
                    course_id=c2.id,
                    batch_label='2024–25',
                    resource_type='recorded_lecture',
                    title='Learning With Errors (LWE) & Post-Quantum Key Exchange',
                    description='Recorded classroom walkthrough covering matrix-vector noise distributions.',
                    formula=r'\mathbf{b} = \mathbf{A}\mathbf{s} + \mathbf{e} \pmod{q}',
                    video_url='https://www.youtube.com/embed/dQw4w9WgXcQ',
                ),
            ])

        # 6. Lecture Series
        if not await db.scalar(select(LectureSeries)):
            db.add_all([
                LectureSeries(series_type='Faculty Lecture Series', title='Post-Quantum Migration: Mathematical Foundations of ML-KEM', speaker='Prof. Namita Tiwari', affiliation='Department of Mathematics & Cryptography', event_date='Jan 18, 2027 • 4:00 PM IST', status='Upcoming', summary='Deep dive into Module-LWE hardness assumptions and practical key encapsulation parameters.'),
                LectureSeries(series_type='Student Lecture Series', title='From Fermat’s Little Theorem to Modern Primality Testing (AKS)', speaker='Diya Chatterjee (2024–25 Batch)', affiliation='Student Knowledge Hub Fellow', event_date='Jan 25, 2027 • 5:00 PM IST', status='Upcoming', summary='Student-led seminar unpacking polynomial-time deterministic primality testing.'),
                LectureSeries(series_type='Faculty Lecture Series', title='Pairing-Based Cryptography: Bilinear Maps Made Intuitive', speaker='Prof. Namita Tiwari', affiliation='Invited Colloquium Archive', event_date='Nov 14, 2026', status='Recorded', summary='Complete recorded session with annotated slides and problem set.'),
            ])

        # 7. Presentations
        if not await db.scalar(select(Presentation)):
            db.add_all([
                Presentation(student_name='Aarav Sharma', batch_label='2024–25', subject='Modern Cryptography', category='Research', title='Zero-Knowledge Succinct Proofs (zk-SNARKs) from Polynomial Commitments', abstract='An intuitive algebraic walkthrough of arithmetic circuits, KZG commitments, and pairing-friendly curves.', is_best_pick=True, consent_public=True, status='approved'),
                Presentation(student_name='Ishita Sen', batch_label='2023–24', subject='Post-Quantum Cryptography', category='Project', title='Visualizing the LLL Lattice Basis Reduction Algorithm in Python', abstract='Interactive geometric demonstration of Gram-Schmidt orthogonalization and short vector approximations.', is_best_pick=True, consent_public=True, status='approved'),
                Presentation(student_name='Kabir Mehta', batch_label='2024–25', subject='Abstract Algebra', category='PPT Showcase', title='Finite Field Arithmetic & AES S-Box Algebraic Structure', abstract='How GF(2^8) inversion and affine transformations create optimal differential uniformity.', is_best_pick=False, consent_public=True, status='approved'),
            ])

        # 8. Alumni Profiles
        if not await db.scalar(select(AlumniProfile)):
            db.add_all([
                AlumniProfile(name='Meera Nair', batch_label='2020–21', designation='Senior Cryptography Researcher', organization='ETH Security Labs', industry='Cybersecurity & R&D', location='Zurich', higher_education='M.Tech + Research Fellow', story='Prof. Tiwari’s number theory problem sets taught me how to think from first principles. Today I mentor current batches on PQC careers.', available_for_mentorship=True, mentorship_topics=['Post-Quantum Cryptography', 'Research Careers'], consent_public=True, status='approved'),
                AlumniProfile(name='Rohan Kulkarni', batch_label='2019–20', designation='Doctoral Researcher (Algebraic Geometry)', organization='IIT Bombay', industry='Academia & Pure Math', location='Mumbai', higher_education='Ph.D. Candidate', story='My very first student presentation in 2019 sparked my love for elliptic curves and led directly to my doctoral research.', available_for_mentorship=True, mentorship_topics=['Ph.D. Applications', 'Elliptic Curves'], consent_public=True, status='approved'),
                AlumniProfile(name='Ananya Verma', batch_label='2018–19', designation='Lead Security Architect', organization='FinCrypt Systems', industry='FinTech Security', location='Bengaluru', story='Even six years after graduating, NAMITRA keeps me connected to Prof. Tiwari’s classroom and bright juniors.', available_for_mentorship=True, mentorship_topics=['Industry Security', 'Applied Cryptography'], consent_public=True, status='approved'),
            ])

        # 9. Testimonials
        if not await db.scalar(select(Testimonial)):
            db.add_all([
                Testimonial(name='Siddharth Joshi', batch_label='2021–22', role_label='Quantitative Analyst', course_name='Abstract Algebra & Number Theory', quote='Ma’am never rushed to the formula—she made us feel the beauty of why a proof works. That mindset stays with you for life.', testimonial_type='Written', consent_public=True, status='approved'),
                Testimonial(name='Priya Deshmukh', batch_label='2022–23', role_label='Applied Cryptographer', course_name='Modern Cryptography', quote='The Student Presentation Gallery gave me the confidence to defend my research in front of industry experts.', testimonial_type='Video', consent_public=True, status='approved'),
            ])

        # 10. Initiatives & Publications
        if not await db.scalar(select(Initiative)):
            db.add_all([
                Initiative(title='Post-Quantum Cryptography Reading Circle', category='Student Development Initiative', period='2025–2026', description='Weekly cross-batch reading group uniting current M.Sc. students with alumni researchers.', outcome='18 collaborative paper walkthroughs & 4 joint research proposals.'),
                Initiative(title='National Workshop on Mathematical Foundations of Cybersecurity', category='Workshop & Collaboration', period='Oct 2026', description='3-day hands-on workshop bridging finite field theory, SageMath labs, and protocol analysis.', outcome='240+ participants across 14 universities.'),
            ])

        if not await db.scalar(select(Publication)):
            db.add_all([
                Publication(pub_type='Journal Paper', title='Compact Lattice-Based Signatures with Tighter Security Reductions in the QROM', authors='N. Tiwari, R. Kulkarni, M. Nair', venue='Journal of Mathematical Cryptology', year=2025, formula=r'\mathbf{A}\mathbf{z} \equiv \mathbf{u} \pmod{q}, \quad \|\mathbf{z}\|_2 \le \beta', abstract='Proposes a refined rejection sampling bound reducing signature size by 14% while preserving post-quantum security.'),
                Publication(pub_type='Book Chapter', title='Pedagogical Frameworks for Teaching Elliptic Curve Arithmetic to Undergraduate Cohorts', authors='N. Tiwari', venue='Springer Advances in Mathematics Education', year=2024, formula=r'E(\mathbb{F}_p): y^2 \equiv x^3 + ax + b \pmod{p}', abstract='Demonstrates geometric group law visualizations and SageMath interactive notebooks for first-time learners.'),
                Publication(pub_type='Funded Project', title='Lightweight Post-Quantum Authentication for Edge IoT Devices', authors='PI: Prof. Namita Tiwari', venue='National Science & Cryptography Grant', year=2024, abstract='Designing memory-efficient NTT polynomial multipliers for constrained microcontrollers.'),
            ])

        await db.commit()
    await engine.dispose()


if __name__ == '__main__':
    asyncio.run(seed_database())
    print('Database seeded successfully.')
