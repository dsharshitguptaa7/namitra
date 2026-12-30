import asyncio
from sqlalchemy import delete, select
from app.database import AsyncSessionLocal
from app.models import FacultyProfile, Publication
from app.services.cache import invalidate_public_cache

CV_DATA = {
    'at_a_glance': [
        {'label': 'Total Publications', 'value': '66', 'detail': '25 Journal · 29 Conf · 9 Chapters · 3 Books'},
        {'label': 'Teaching & Research', 'value': '14+ yrs', 'detail': 'CSJM University & Engineering Institutes'},
        {'label': 'SCI / Scopus Journals', 'value': '21', 'detail': 'Wiley, Springer, Elsevier, Taylor & Francis'},
        {'label': 'Int’l Conferences', 'value': '33', 'detail': '13 in Springer LNCS/LNICST/LNNS & IEEE'},
        {'label': 'Patents', 'value': '17', 'detail': '14 Published · 3 Under Filing'},
        {'label': 'Ph.D. Scholars', 'value': '6', 'detail': '2 Awarded (2026) · 4 Ongoing'},
        {'label': 'PI Funding', 'value': '₹10.5 L', 'detail': 'DST C3iHub IIT Kanpur & CSJMU'},
        {'label': 'Events Organised', 'value': '5', 'detail': 'AICTE, DRDO, SERB & Springer'},
    ],
    'key_roles': [
        'Dean R&D, CSJMU (2025–)',
        'Head, Dept. of Mathematics (2023–25)',
        'PI, DST C3iHub IIT Kanpur Project',
        'Convener, ICGIMRDF 2025 (Springer)',
    ],
    'keywords': [
        'Cryptography', 'Digital Signatures', 'Proxy Signature', 'Post-Quantum Cryptography',
        'Multivariate Public Key Cryptography', 'Hidden Field Equations', 'Oil-Vinegar',
        'Lattice-Based Cryptography', 'NTRU', 'CRYSTALS-Dilithium', 'Elliptic Curve Cryptography',
        'ECDLP', 'Provable Security', 'Random Oracle Model', 'Cryptanalysis',
        'Blockchain Security', 'IoT Security', 'Biometric Cryptosystems', 'Concept Drift',
        'Intrusion Detection', 'Fractional Calculus',
    ],
    'skills': {
        'mathematics': [
            'Abstract Algebra, Finite Fields & Number Theory',
            'Elliptic Curves & Discrete Logarithm Problems',
            'Linear Algebra & Matrix Theory',
            'Multivariate Polynomial Systems',
            'Real Analysis & Differential Equations',
            'Fractional Calculus & Mathematical Modelling',
            'Probability, Statistics & Operations Research',
            'Discrete Mathematics',
        ],
        'computer_science': [
            'Design & Cryptanalysis of Public Key Schemes',
            'Post-Quantum Cryptography (NIST PQC standards)',
            'Provable Security & Random Oracle Model Proofs',
            'Blockchain & IoT Security Protocols',
            'Biometric Authentication & Template Protection',
            'Machine Learning for Cybersecurity (Concept Drift, IDS)',
            'Data Structures & Algorithms',
            'Statistical Computing in R',
        ],
    },
    'education': [
        {
            'degree': 'Ph.D.',
            'specialisation': 'Cryptography',
            'institution': 'Motilal Nehru National Institute of Technology (MNNIT), Allahabad',
            'year': '2010 – 2013',
            'thesis': 'A Study of Proxy Signature and its Variants',
            'supervisor': 'Prof. Sahadeo Padhye, Dept. of Mathematics, MNNIT Allahabad',
            'outcome': '7 journal papers (Wiley, Springer, Taylor & Francis) & 5 conference papers (Springer LNCS/LNICST, IEEE).',
        },
        {
            'degree': 'M.Sc.',
            'specialisation': 'Pure Mathematics',
            'institution': 'Indian Institute of Technology (IIT) Kanpur',
            'year': '2008',
        },
        {
            'degree': 'B.Sc.',
            'specialisation': 'Physics, Chemistry, Mathematics',
            'institution': 'Brahmanand PG College, CSJM University, Kanpur',
            'year': '2006',
        },
    ],
    'qualifying_exams': [
        {'exam': 'CSIR-JRF and NET', 'subject': 'Mathematical Sciences', 'body': 'CSIR, New Delhi', 'year': '2020', 'result': 'All India Rank 81'},
        {'exam': 'GATE', 'subject': 'Mathematics', 'body': 'IIT Guwahati', 'year': '2010', 'result': '93 Percentile'},
    ],
    'experience': [
        {'position': 'Professor', 'department': 'Department of Mathematics, School of Basic Sciences', 'institution': 'CSJM University, Kanpur', 'period': '25 Jun 2026 – present'},
        {'position': 'Associate Professor', 'department': 'Dept. of Computer Application, UIET; Joint Faculty, Dept. of Mathematics (from Oct 2024)', 'institution': 'CSJM University, Kanpur', 'period': '26 Jul 2023 – 24 Jun 2026'},
        {'position': 'Assistant Professor', 'department': 'Department of Mathematics, School of Basic Sciences', 'institution': 'CSJM University, Kanpur', 'period': '11 Nov 2021 – 25 Jul 2023'},
        {'position': 'Assistant Professor', 'department': 'Department of Computer Application, UIET', 'institution': 'CSJM University, Kanpur', 'period': '13 Jan 2017 – 10 Nov 2021'},
        {'position': 'Assistant Professor', 'department': 'Department of Basic Sciences & Humanities', 'institution': 'PSIT, Kanpur (AKTU)', 'period': 'Jan 2014 – Dec 2016'},
        {'position': 'Assistant Professor', 'department': 'Engineering & Management', 'institution': 'Naraina Vidya Peeth, Kanpur (UPTU)', 'period': '22 Aug 2013 – 20 Jan 2014'},
        {'position': 'Senior Lecturer', 'department': 'Mathematics', 'institution': 'Maharana Pratap Engineering College, Kanpur (UPTU)', 'period': 'Aug 2008 – Dec 2009'},
    ],
    'admin_roles': [
        {'role': 'Dean, Research and Development', 'institution': 'CSJM University, Kanpur', 'period': 'Mar 2025 – present'},
        {'role': 'Head, Department of Mathematics', 'institution': 'CSJM University, Kanpur', 'period': 'Jun 2023 – Jun 2025'},
        {'role': 'Assistant Dean, R&D Cell', 'institution': 'CSJM University, Kanpur', 'period': 'Jun 2023 – Mar 2025'},
        {'role': 'Convener, Seminars & Conferences Committee', 'institution': 'CSJM University, Kanpur', 'period': '2021–22 – 2025–26'},
        {'role': 'Member, Admission Committee', 'institution': 'CSJM University, Kanpur', 'period': '2017–18 – 2019–20'},
        {'role': 'External Expert, Academic Audit', 'institution': 'HBTU, Kanpur', 'period': '23 Nov 2023'},
    ],
    'research_projects': [
        {
            'title': 'Design and Analysis of Multivariate Digital Signature as a Post-Quantum Candidate in NIST',
            'role': 'Principal Investigator',
            'agency': 'DST, C3iHub, IIT Kanpur',
            'amount': '₹10,00,000',
            'period': 'Jul 2024 – present',
            'status': 'Ongoing',
            'summary': 'Designs and analyses a multivariate public key signature scheme as a post-quantum candidate under NIST PQC, covering algebraic/structural attack analysis and key/signature size benchmarks.',
        },
        {
            'title': 'A New Elliptic Curve based Designated Verifier Signature Scheme in Blockchain for Keeping Records Safely in Decentralized Systems',
            'role': 'Principal Investigator',
            'agency': 'CSJM University, Kanpur',
            'amount': '₹50,000',
            'period': 'Mar 2023 – Mar 2024',
            'status': 'Completed',
            'summary': 'Designed an ECC-based Designated Verifier Signature scheme to secure decentralized blockchain records with small key sizes and low computation cost.',
        },
    ],
    'phd_scholars': [
        {'name': 'Shiv Gulam', 'reg_no': 'PHD202300001928', 'orcid': '0009-0003-7080-5533', 'thesis': 'A Study on Digital Signatures in Elliptic Curve Cryptography', 'status': 'Awarded, 2026'},
        {'name': 'Akhilesh Singh', 'reg_no': 'PHD202300000620', 'orcid': '0009-0007-6132-7583', 'thesis': 'Multimodal Biometric Authentication Using Ear and Palmprint', 'status': 'Awarded, 2026'},
        {'name': 'Shikha Mishra', 'reg_no': 'PHD202400001652', 'orcid': '0009-0006-5546-199X', 'thesis': 'A Study of Similarity Assessment Methods to Determine Curve Similarity', 'status': 'Ongoing'},
        {'name': 'Anjali Yagik', 'reg_no': 'PHD202400000267', 'orcid': '0009-0005-3574-6691', 'thesis': 'Investigating Concept Drift in Machine Learning Models and Its Impact on Cybersecurity', 'status': 'Ongoing'},
        {'name': 'Rishika Vishwakarma', 'reg_no': 'PHD202500000609', 'orcid': '0009-0007-9700-8031', 'thesis': 'A Study on Multivariate Quadratic Digital Signature Scheme (MQDSS)', 'status': 'Ongoing'},
        {'name': 'Saumya Yadav', 'reg_no': 'PHD202500001059', 'orcid': '0009-0005-3408-7751', 'thesis': 'A Study of LWE-based Digital Signature Schemes over Lattice-based Cryptography', 'status': 'Ongoing'},
    ],
    'patents': [
        {'title': 'Investigating the Cases of Novel Coronavirus Disease (COVID-19) Using Intelligent Dynamic Statistical Techniques', 'authors': 'N. Tiwari, C. E. Khedkar, A. E. Khedkar, K. K. Shinde, B. K. Sarkar, P. K. Singh', 'app_no': '202211001660', 'status': 'Published', 'date': '28 Jan 2022'},
        {'title': 'A System for Post-Quantum Cryptography Utilizing a Hash Function', 'authors': 'N. Tiwari, A. Dixit', 'app_no': '202411051901', 'status': 'Published', 'date': '16 Jul 2024'},
        {'title': 'Barium Titanate and Strontium Doped Barium Titanate Based Heterostructure Energy Storage', 'authors': 'N. Tiwari, A. Dixit', 'app_no': '202411051925', 'status': 'Published', 'date': '16 Jul 2024'},
        {'title': 'New Efficient Digital Signature Scheme Utilizing Rank on Circulant Matrix', 'authors': 'N. Tiwari, H. Singh, P. N. Pathak', 'app_no': '202411066456', 'status': 'Published', 'date': '03 Sep 2024'},
        {'title': 'Proxy Blind Signature Approach Using a Reformed Discrete Logarithmic Problem', 'authors': 'N. Tiwari, R. Vishwakarma, A. Virmani', 'app_no': '202411066448', 'status': 'Published', 'date': '03 Sep 2024'},
        {'title': 'Statistical Method and R Software for Identifying Similarities between Curves', 'authors': 'N. Tiwari, S. Mishra, A. Yagik', 'app_no': '202411066446', 'status': 'Published', 'date': '03 Sep 2024'},
        {'title': 'Digital Signature System Based on Elliptic Curve Cryptography in a High-Speed Network', 'authors': 'N. Tiwari, S. Gulam, A. Tiwari', 'app_no': '202411071591', 'status': 'Published', 'date': '11 Oct 2024'},
        {'title': 'Method for Generating a Proxy Signature Using Elliptic Curve Cryptography and Chaotic Maps', 'authors': 'N. Tiwari, A. Virmani, S. K. Porwal, Y. Chandra, H. Shukla', 'app_no': '202411071592', 'status': 'Published', 'date': '11 Oct 2024'},
        {'title': 'Quantum-Assisted Differential Privacy Mechanisms for Vector Embeddings', 'authors': 'N. Tiwari', 'app_no': '202411072382', 'status': 'Published', 'date': '18 Oct 2024'},
        {'title': 'System for Detecting Drift in Machine Learning Models for Cybersecurity Applications', 'authors': 'A. Yagik, N. Tiwari', 'app_no': '202411099265', 'status': 'Published', 'date': '03 Jan 2025'},
        {'title': 'Lie Group-Based Predictive Control Systems for Autonomous Robotics and Quantum Computing Optimization', 'authors': 'N. Tiwari, S. Omar', 'app_no': '202511018289', 'status': 'Published', 'date': '23 Mar 2025'},
        {'title': 'Fe-DRAM Chip Materials for Ensuring Privacy through Data Science and Cryptosystem', 'authors': 'A. Dixit, N. Tiwari', 'app_no': 'Filed 23 Mar 2025', 'status': 'Published', 'date': '23 Mar 2025'},
        {'title': 'Entropy-Governed Iris Authentication System', 'authors': 'P. Pandey, N. Tiwari', 'app_no': '202611083685', 'status': 'Published', 'date': '28 Aug 2026'},
        {'title': 'Kiosk-Based Multi-Authority Approval System', 'authors': 'R. Vishwakarma, N. Tiwari', 'app_no': '202611083895', 'status': 'Published', 'date': '04 Sep 2026'},
        {'title': 'Secure Drift-Aware Intrusion Detection System', 'authors': 'A. Yagik, N. Tiwari', 'app_no': 'Under Filing', 'status': 'Under Filing', 'date': '2026'},
        {'title': 'CRYSTALS-Dilithium Proxy Signature Scheme for Secure Delegated Authentication', 'authors': 'S. Yadav, N. Tiwari', 'app_no': 'Under Filing', 'status': 'Under Filing', 'date': '2026'},
        {'title': 'Adaptive Post-Quantum Cryptographic Security Layer for Intelligent Traffic Networks', 'authors': 'P. Pandey, N. Tiwari', 'app_no': 'Under Filing', 'status': 'Under Filing', 'date': '2026'},
    ],
    'events_organised': [
        {'role': 'Convener', 'event': 'International Conference on Global Issues in Multidisciplinary Research for a Digital Future (ICGIMRDF 2025)', 'venue': 'CSJM University, Kanpur (Proceedings: Springer)', 'dates': '16–17 Feb 2025'},
        {'role': 'Coordinator', 'event': 'International Conference on Cryptology and Network Security with Machine Learning (ICCNSML 2022)', 'venue': 'PSIT, Kanpur (AICTE, DRDO, SERB)', 'dates': '16–18 Dec 2022'},
        {'role': 'Coordinator', 'event': 'National Workshop on Vedic Mathematics (NWVM-23)', 'venue': 'Dept. of Mathematics, CSJMU', 'dates': '24–25 Apr 2023'},
        {'role': 'Convener', 'event': 'Five-Day National Workshop on Data Science and Machine Learning (NWDSML-22)', 'venue': 'Dept. of Mathematics, CSJMU', 'dates': '15–19 Jul 2022'},
        {'role': 'Organising Committee Member', 'event': 'Virtual National Conference on New Trends in Applied Mathematics 2021', 'venue': 'Dept. of Mathematics, UIET, CSJMU', 'dates': '11–12 Oct 2021'},
    ],
    'invited_talks': [
        {'title': 'Cryptography: Understanding the Basics, Classical to Modern', 'venue': 'SERB-sponsored Karyashala on Quantum Computing, Dept. of ECE, NIT Patna', 'dates': '29 Jun–4 Jul 2024'},
        {'title': 'An Introduction to Cryptography', 'venue': 'Two-Day Conf. on AI: Scope & Applications (Govt. of U.P.), Brahmanand College, Kanpur', 'dates': '28–29 Mar 2024'},
        {'title': 'Mathematical Modelling through Systems of Ordinary Differential Equations', 'venue': 'Dept. of Mathematics, School of Basic Sciences, CSJM University, Kanpur', 'dates': '6–15 Jun 2022'},
    ],
    'econtent': [
        {'title': 'Self-Learning Material (e-text & video lectures), Blocks 2 & 5, BCA (Mathematics)', 'venue': 'Dronacharya Centre for Online & Distance Education, CSJMU', 'year': '2024'},
        {'title': 'Four-quadrant e-content module: Unit IV "Advanced AI Applications and Research Tools"', 'venue': 'AI for All (Science), UG, CSJMU LMS (Samarth)', 'year': '2025'},
    ],
    'moocs': [
        {'course': 'Engineering Mathematics – I', 'platform': 'SWAYAM-NPTEL', 'duration': '12 weeks', 'period': 'Jul–Oct 2023'},
        {'course': 'Operations Research', 'platform': 'SWAYAM-NPTEL', 'duration': '8 weeks', 'period': 'Jul–Sep 2023'},
        {'course': 'Foundations of Cryptography', 'platform': 'SWAYAM-NPTEL', 'duration': '8 weeks', 'period': 'Jan–May 2025'},
    ],
    'memberships': [
        {'society': 'Cryptology Research Society of India (CRSI)', 'type': 'Life Member', 'member_no': 'L/471', 'validity': 'Lifetime'},
        {'society': 'Indian Society for Technical Education (ISTE)', 'type': 'Life Member', 'member_no': 'LM/112010', 'validity': 'Lifetime'},
        {'society': 'Soft Computing Research Society (SCRS), India', 'type': 'Long-Term Member (5 yrs)', 'member_no': '2024-02-23-5163', 'validity': 'Feb 2024 – Feb 2029'},
        {'society': 'Artificial Intelligence & Machine Learning Association (AMIEE)', 'type': 'Life Member', 'member_no': 'AMI/25/01330', 'validity': 'Lifetime, since Jun 2025'},
        {'society': 'Edwin Group of Journals (Edwin Incorporation), India', 'type': 'Editorial Role — Editor', 'member_no': 'Editorial Board', 'validity': 'Active'},
    ],
}

PUBLICATIONS = [
    # SCI/Scopus Journal Papers
    ('Journal Paper', 'Cryptanalysis of Post-Quantum Linkable Ring Signature Schemes', 'S. Omar, N. Tiwari, S. Padhye', 'Sādhanā, Springer, vol. 51, art. 309 (SCIE)', 2026, 'https://doi.org/10.1007/s12046-026-03281-8', '', 'Cryptanalysis and structural security evaluation of post-quantum linkable ring signature schemes.'),
    ('Journal Paper', 'Exploring Approaches for Curve Similarity: A Comprehensive Review', 'S. Mishra, N. Tiwari', 'International Journal of Mathematical Sciences and Computing, vol. 12, no. 3, pp. 124–138', 2026, 'https://doi.org/10.5815/ijmsc.2026.03.07', '', 'Comprehensive mathematical review of similarity assessment methods for curves.'),
    ('Journal Paper', 'A Novel RSA Cryptosystem Variant Using Chaotic Exponent Selection and Ciphertext Blinding', 'A. Fatima, N. Tiwari', 'International Journal of Mathematical Sciences and Computing, vol. 12, no. 1, pp. 17–28', 2026, 'https://doi.org/10.5815/ijmsc.2026.01.02', r'c \equiv (m \cdot r^e)^d \pmod N', 'RSA variant combining chaotic exponent selection and blinding for side-channel resilience.'),
    ('Journal Paper', 'Identity based Proxy Blind Signature Scheme using NTRU Lattices', 'S. Singh, S. Rawal, S. Padhye, N. Tiwari', 'Information and Computation, Elsevier, vol. 304, art. 105284 (SCIE)', 2025, 'https://doi.org/10.1016/j.ic.2025.105284', r'\mathcal{R}_q = \mathbb{Z}_q[X]/(X^N - 1)', 'Post-quantum identity-based proxy blind signature over NTRU lattices.'),
    ('Journal Paper', 'Triad Analysis by Design, Security, and Evolution of HFE, MI, and Oil-Vinegar Cryptosystems', 'R. Vishwakarma, N. Tiwari', 'International Journal of Applied Mathematics, vol. 38, no. 7s', 2025, 'https://doi.org/10.12732/ijam.v38i7s.580', '', 'Comparative security and structural evolution analysis of multivariate public key families.'),
    ('Journal Paper', 'Secure IoT Data Transmission Using ECC-Based Hybrid Cryptographic Schemes', 'S. Gulam, N. Tiwari, P. Kumar', 'Panamerican Mathematical Journal, vol. 35, no. 4s, pp. 1226–1239', 2025, 'https://doi.org/10.52783/pmj.v35.i4s.5961', '', 'Lightweight ECC hybrid cryptography for resource-constrained IoT networks.'),
    ('Journal Paper', 'Efficient Collective Signature-Based Attestation for Integrity and Tamper Detection in Biomedical Sensor Networks', 'S. Gulam, N. Tiwari, P. Kumar', 'Journal of Applied Bioanalysis, vol. 11, no. 1s, pp. 561–570', 2025, 'https://doi.org/10.53555/jab.v11si1.487', '', 'Collective attestation protocol ensuring integrity in biomedical sensor networks.'),
    ('Journal Paper', 'Unveiling Drift in Machine Learning Models Integrating with Cybersecurity', 'A. Yagik, N. Tiwari', 'International Journal of Applied Mathematics, vol. 38, no. 10s, pp. 2038–2058', 2025, 'https://doi.org/10.12732/ijam.v38i10s.1089', '', 'Analysis of concept drift in ML-driven cybersecurity and intrusion detection.'),
    ('Journal Paper', 'New Proxy Signature Scheme over Elliptic Curves using Chaotic Maps Applicable during Pandemic COVID-19', 'N. Tiwari, M. Rahul, A. Prakash, S. K. Jha, V. Yadav', 'Recent Advances in Electrical & Electronic Engineering, Bentham, vol. 17, no. 9, pp. 859–864', 2024, 'https://doi.org/10.2174/2352096516666230915113801', '', 'ECC + chaotic map proxy signature scheme for remote medical delegation.'),
    ('Journal Paper', 'A New Fail-Stop Group Signature over Elliptic Curves Secure against Computationally Unbounded Adversary', 'N. Tiwari, M. Rahul, R. Shukla, D. Tyagi, A. Prakash', 'International Journal of Electrical and Electronics Research, vol. 10, no. 2, pp. 150–153', 2022, 'https://doi.org/10.37391/IJEER.100217', '', 'Fail-stop group signature over elliptic curves protecting against unbounded adversaries.'),
    ('Journal Paper', 'On the Security of Pairing-free Certificateless Digital Signature Schemes using ECC', 'N. Tiwari', 'ICT Express, Elsevier, vol. 1, no. 2, pp. 94–95 (SCIE)', 2015, 'https://doi.org/10.1016/j.icte.2015.12.001', '', 'Cryptanalysis of pairing-free certificateless ECC signature schemes.'),
    ('Journal Paper', 'ECDLP based Certificateless Proxy Signature Scheme with Message Recovery', 'N. Tiwari, S. Padhye', 'Transactions on Emerging Telecommunications Technologies, Wiley, vol. 26, no. 3, pp. 346–354 (SCIE)', 2015, 'https://doi.org/10.1002/ett.2608', '', 'Certificateless proxy signature with message recovery under ECDLP hardness.'),
    ('Journal Paper', 'Provable Secure ID-based Designated Verifier Proxy Signature without Pairings', 'N. Tiwari, S. Padhye', 'Journal of Discrete Mathematical Sciences and Cryptography, Taylor & Francis, vol. 17, no. 3, pp. 199–212', 2014, 'https://doi.org/10.1080/09720529.2013.841396', '', 'Pairing-free ID-based designated verifier proxy signature with formal security proof.'),
    ('Journal Paper', 'Efficient ID-based Multi-Proxy Multi-Signature without Bilinear Maps in ROM', 'N. Tiwari, S. Padhye, D. He', 'Annals of Telecommunications, Springer, vol. 68, no. 3, pp. 231–237 (SCIE)', 2013, 'https://doi.org/10.1007/s12243-012-0315-x', '', 'Random Oracle Model proof for pairing-free ID-based multi-proxy multi-signature.'),
    ('Journal Paper', 'Provable Secure Proxy Signature Scheme without Bilinear Pairings', 'N. Tiwari, S. Padhye', 'International Journal of Communication Systems, Wiley, vol. 26, no. 5, pp. 644–650 (SCIE)', 2013, 'https://doi.org/10.1002/dac.1367', '', 'Efficient pairing-free proxy signature scheme with provable security.'),
    ('Journal Paper', 'Analysis on the Generalization of Proxy Signature', 'N. Tiwari, S. Padhye', 'Security and Communication Networks, Wiley, vol. 6, no. 5, pp. 549–556', 2013, 'https://doi.org/10.1002/sec.581', '', 'Security analysis of generalized proxy signature constructions.'),
    # Conferences (Springer & IEEE)
    ('Conference', 'A Hybrid DDM-ADWIN Framework for Concept Drift Detection and Adaptation in Machine Learning Data Streams: DA-HDD', 'A. Yagik, N. Tiwari', 'Proc. ICAIN 2025, BITS Pilani Dubai, LNNS vol. 1953, Springer, pp. 268–278', 2026, 'https://doi.org/10.1007/978-3-032-24929-6_22', '', 'Hybrid concept-drift detection framework for streaming cybersecurity analytics.'),
    ('Conference', 'Cryptographic Innovations in Digital Signatures: An In-Depth Review of Elliptic Curve Cryptography', 'S. Gulam, N. Tiwari', 'ICICC 2025, LNNS vol. 1437, Springer, pp. 265–275', 2026, 'https://doi.org/10.1007/978-981-96-7526-5_29', '', 'Comprehensive review of ECC digital signature innovations.'),
    ('Conference', 'New Post-Quantum Crypto-Algorithm Utilizing Hash Function: Applicable in Blockchain', 'N. Tiwari, S. Dwivedi, S. Singh', 'ICICC 2024, LNNS vol. 1039, Springer, pp. 535–541', 2025, 'https://doi.org/10.1007/978-981-97-4152-6_39', '', 'Hash-based post-quantum cryptographic construction for blockchain integrity.'),
    ('Conference', 'New Efficient Digital Signature Scheme Utilizing Rank on Circulant Matrix', 'N. Tiwari, H. Singh, A. Chauhan', 'Proc. ICCCN 2024, LNNS vol. 1294, Springer, pp. 253–260', 2025, 'https://doi.org/10.1007/978-981-96-3253-4_18', '', 'Rank-metric / circulant matrix digital signature scheme.'),
    ('Conference', 'An ID-Based Proxy Multi-Signature Scheme without Bilinear Pairings', 'N. Tiwari, S. Padhye', 'InfoSecHiComNet 2011, LNCS vol. 7011, Springer, pp. 83–92', 2011, 'https://doi.org/10.1007/978-3-642-24586-2_9', '', 'Foundational pairing-free ID-based proxy multi-signature construction.'),
    ('Conference', 'New Proxy Signature Scheme with Message Recovery using Verifiable Self-Certified Public Keys', 'N. Tiwari, S. Padhye', '2nd IEEE Int. Conf. on Computer & Communication Technology (ICCCT-2011), IEEE, pp. 539–544', 2011, 'https://doi.org/10.1109/ICCCT.2011.6075130', '', 'Self-certified public key proxy signature with message recovery.'),
    # Books & Book Chapters
    ('Book', 'Global Issues in Multidisciplinary Research for a Digital Future (Edited Volume)', 'N. Tiwari (Ed.)', 'Springer, ISBN: 978-93-48679-07-9', 2026, '', '', 'Edited Springer volume emerging from ICGIMRDF 2025 at CSJM University, Kanpur.'),
    ('Book', 'Concepts of Mathematics I (for BCA Students)', 'N. Tiwari', 'Edwin Group of Publications, ISBN: 978-93-92446-36-8', 2026, '', '', 'Undergraduate textbook covering foundational discrete and algebraic mathematics.'),
    ('Book', 'Pairing-free Proxy Signature based on ECDLP', 'N. Tiwari', 'LAP LAMBERT Academic Publishing, Germany, ISBN: 978-3659909726', 2016, '', '', 'Monograph on pairing-free elliptic curve proxy signature schemes.'),
    ('Book Chapter', 'Role of Cryptography in Cyber-Physical Systems', 'S. Omar, A. Ghatak, N. Tiwari, D. Mehrotra', 'Cyber Physical Systems: Security Concerns and Practices, Bentham Science, pp. 105–119', 2026, 'https://doi.org/10.2174/9798898817053126010007', '', 'Cryptographic architectures for securing cyber-physical infrastructure.'),
    ('Book Chapter', 'Significance of Cryptography Techniques in Blockchain', 'S. Omar, N. Tiwari, V. Shukla, M. Prajapati, S. Rawal', 'Applications of Blockchain Technology, Ch. 7, Chapman & Hall/CRC, Taylor & Francis', 2025, '', '', 'Role of digital signatures and hash constructions in decentralized ledgers.'),
    ('Book Chapter', 'Emerging Frontiers: Post-Quantum Cryptography and Secure Communication', 'N. Tiwari, M. Rahul, V. Yadav', 'Computational Intelligence and Its Applications, Ch. 1, Bentham Science, pp. 1–12', 2025, 'https://doi.org/10.2174/9789815313321125010003', '', 'Overview of lattice-based, multivariate, and hash-based post-quantum primitives.'),
    ('Book Chapter', 'Internet of Things (IoT): Security and Privacy Issues in IoT and Its Solutions', 'N. Tiwari, A. Tripathi, A. Virmani, P. K. Agarwal', 'Internet of Things Vulnerabilities and Recovery Strategies, Ch. 11, CRC Press, Taylor & Francis', 2024, '', '', 'Lightweight cryptographic protocols for IoT privacy and recovery.'),
]


async def seed_cv():
    if AsyncSessionLocal is None:
        raise RuntimeError('DATABASE_URL not configured')

    async with AsyncSessionLocal() as db:
        profile = await db.scalar(select(FacultyProfile))
        if profile is None:
            profile = FacultyProfile(
                brand='NAMITRA',
                name='Prof. Namita Tiwari',
                title='Professor, Department of Mathematics & Dean, Research and Development',
                tagline='Cryptography, Post-Quantum Security & Mathematical Thinking — Connecting Generations of Learners.',
            )
            db.add(profile)

        profile.name = 'Prof. Namita Tiwari'
        profile.title = 'Professor, Department of Mathematics & Dean, Research and Development'
        profile.institution = 'School of Basic Sciences, CSJM University, Kanpur, India'
        profile.email = 'namitatiwari@csjmu.ac.in'
        profile.phone = '+91 9935814160'
        profile.years_experience = '14+ yrs'
        profile.academic_ids = {
            'orcid': '0000-0002-9039-5696',
            'scopus': '57194700845',
            'wos': 'GWV-2401-2022',
            'google_scholar': 'HPJdmZkAAAAJ',
            'vidwan': '256735',
        }
        profile.short_bio = (
            'Professor of Mathematics and Dean, Research and Development at CSJM University, Kanpur, '
            'with over 14 years of teaching and research experience. Ph.D. in Cryptography from MNNIT Allahabad, '
            'M.Sc. in Pure Mathematics from IIT Kanpur, and CSIR-JRF (AIR 81). Principal Investigator of a DST C3iHub '
            '(IIT Kanpur) project on multivariate post-quantum signatures, with 66 publications, 17 patent applications, '
            'and doctoral supervision in cryptography and AI security.'
        )
        profile.qualifications = [
            'Ph.D. in Cryptography — MNNIT Allahabad (2010–2013)',
            'M.Sc. in Pure Mathematics — IIT Kanpur (2008)',
            'B.Sc. (PCM) — Brahmanand PG College, CSJM University, Kanpur (2006)',
            'CSIR-JRF & NET (Mathematical Sciences) — All India Rank 81 (2020)',
            'GATE (Mathematics) — 93 Percentile, IIT Guwahati (2010)',
        ]
        profile.research_interests = [
            'Digital Signature Schemes (Proxy, Blind, Group, Ring)',
            'Post-Quantum Cryptography (Multivariate HFE/MI/OV & Lattice NTRU/LWE)',
            'Elliptic Curve & Number-Theoretic Cryptography (ECDLP)',
            'Blockchain, IoT & Biometric Cryptosystems',
            'AI for Cybersecurity (Concept Drift & IDS)',
            'Applied Mathematics & Fractional Differential Equations',
        ]
        profile.achievements = [
            'Dean, Research & Development, CSJM University, Kanpur (Mar 2025 – present)',
            'Head, Department of Mathematics, CSJMU (Jun 2023 – Jun 2025)',
            'PI, DST C3iHub (IIT Kanpur) Post-Quantum Signature Project (₹10,00,000)',
            '66 Total Publications (21 SCI/Scopus Journals, 33 Int’l Conferences, 9 Chapters, 3 Books)',
            '17 Indian Patents (14 Filed & Published, 3 Under Filing)',
            '6 Ph.D. Scholars Supervised (2 Awarded in 2026, 4 Ongoing)',
        ]
        profile.cv_data = CV_DATA

        # Replace publications with curated CV entries
        await db.execute(delete(Publication))
        for pub_type, title, authors, venue, year, doi_url, formula, abstract in PUBLICATIONS:
            db.add(
                Publication(
                    pub_type=pub_type,
                    title=title,
                    authors=authors,
                    venue=venue,
                    year=year,
                    doi_url=doi_url,
                    formula=formula,
                    abstract=abstract,
                )
            )

        await db.commit()
        invalidate_public_cache()
        print(f'CV seeded successfully: {len(PUBLICATIONS)} publications + complete CV profile.')


if __name__ == '__main__':
    asyncio.run(seed_cv())
