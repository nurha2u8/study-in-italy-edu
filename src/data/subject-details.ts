/**
 * Subject Intelligence & Educational Guidance Knowledge Base
 *
 * Authoritative educational intelligence for all English-taught programmes across
 * Italian public universities, officially aligned with:
 * - Italian Ministry of Universities and Research (MUR) Degree Classifications (Laurea L & Laurea Magistrale LM)
 * - European Higher Education Area (Bologna Process: 180 ECTS Bachelor, 120 ECTS Master, EQF 8 PhD)
 * - Embassy of Italy in Dhaka visa language rule: see embassy-language-policy.ts (kept separate from university admission rules)
 * - Regional Student Welfare Agencies (DSU / ER.GO / ALiSEO / EDiSU - 100% Scholarships)
 * - Almalaurea National Graduate Employment and European Salary Benchmarks
 */

export interface ClusterDetail {
  clusterId: string;
  categoryName: string;
  icon: string;
  // Level-specific Overviews
  overview: {
    bachelor: {
      description: string;
      coreFocus: string[];
    };
    master: {
      description: string;
      coreFocus: string[];
    };
    phd: {
      description: string;
      coreFocus: string[];
    };
  };
  // Level-specific Entry Requirements
  entryRequirements: {
    bachelor: {
      eligibleStreams: string[];
      gpaMetric: string;
      entranceExam: string;
      prerequisites: string[];
    };
    master: {
      eligibleDegrees: string[];
      cgpaMetric: string;
      entranceExam: string;
      prerequisites: string[];
    };
    phd: {
      eligibleMasters: string[];
      fundingMetric: string;
      selectionProcess: string;
      prerequisites: string[];
    };
  };
  // Italian Advantage & DSU Scholarships
  whyStudyInItaly: {
    description: string;
    reasons: { title: string; desc: string; icon: string }[];
    scholarshipInfo: string;
  };
  // Career Scope & European Salaries
  careerScope: {
    description: string;
    roles: string[];
    salaryItaly: string;
    salaryEurope: string;
    topHiringSectors: string[];
  };
  // European Post-Study Work Rights
  workRights: {
    visaType: string;
    duration: string;
    stayBackNote: string;
  };
}

export interface SubjectDetailInfo {
  clusterId: string;
  categoryName: string;
  badge: string;
  icon: string;
  level: "Bachelor" | "Master" | "PhD";
  overview: {
    description: string;
    degreeType: string;
    credits: string;
    duration: string;
    coreFocus: string[];
    officialFramework: string;
  };
  targetAudience: {
    description: string;
    eligibleDegrees: string[];
    recommendedCgpa: string;
    prerequisites: string[];
    entranceExam: string;
    languageRequirement: string;
    schoolingRequirement: string;
  };
  whyStudyInItaly: {
    description: string;
    reasons: { title: string; desc: string; icon: string }[];
    scholarshipInfo: string;
  };
  careerScope: {
    description: string;
    roles: string[];
    salaryItaly: string;
    salaryEurope: string;
    topHiringSectors: string[];
  };
  workRights: {
    visaType: string;
    duration: string;
    stayBackNote: string;
  };
}

export const CLUSTERS: Record<string, ClusterDetail> = {
  "ai-robotics": {
    clusterId: "ai-robotics",
    categoryName: "Artificial Intelligence, Machine Learning & Robotics",
    icon: "🤖",
    overview: {
      bachelor: {
        description: "A foundational 3-year undergraduate curriculum covering computer programming (Python, C++), discrete mathematics, probability, core algorithms, linear algebra, introductory neural networks, and basic robotics control.",
        coreFocus: ["Foundations of Computer Programming & Algorithms", "Linear Algebra & Multivariable Calculus", "Probability & Applied Statistics", "Introduction to Machine Learning & Neural Networks", "Robotics Kinematics & Embedded Microcontrollers"]
      },
      master: {
        description: "An advanced 2-year master's curriculum covering deep learning architectures, transformer models, computer vision, natural language processing (LLMs), autonomous systems, reinforcement learning, and edge AI deployment.",
        coreFocus: ["Deep Learning & Transformer Architectures", "Computer Vision & Advanced Image Understanding", "Natural Language Processing (NLP & LLMs)", "Autonomous Navigation & ROS (Robot Operating System)", "Edge Computing & Distributed High-Performance AI"]
      },
      phd: {
        description: "A 3-year doctoral research programme conducting original experimental and theoretical research in generative AI, embodied robotics, trustworthy and explainable AI, neural-symbolic systems, and high-performance supercomputing.",
        coreFocus: ["Generative & Multi-Modal Foundation Models", "Embodied Intelligence & Human-Robot Interaction", "Explainable & Provably Safe AI", "Quantum Machine Learning", "CINECA Leonardo Supercomputer High-Scale Training"]
      }
    },
    entryRequirements: {
      bachelor: {
        eligibleStreams: ["HSC Science with Mathematics & Physics (Bangladesh)", "GCE A-Levels with Mathematics and Physics", "12-Year International High School Diploma with Senior Mathematics"],
        gpaMetric: "High School GPA: Min. 3.50 / 5.00 in Bangladesh (No university CGPA)",
        entranceExam: "CISIA English TOLC-I (Mathematics, Logic, Sciences) or SAT Reasoning Test",
        prerequisites: [
          "12 years of formal schooling (SSC + HSC or A-Levels in Bangladesh)",
          "University admission language proof: as set by each programme's call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka), unless the university records its language verification on Universitaly",
          "Declaration of Value (DOV) from Embassy of Italy in Dhaka or CIMEA Statement of Comparability"
        ]
      },
      master: {
        eligibleDegrees: ["BSc in Computer Science & Engineering (CSE)", "BSc in Electrical & Electronic Engineering (EEE)", "BSc in Applied Mathematics / Statistics", "BSc in Robotics / Mechatronics / Data Science"],
        cgpaMetric: "Bachelor's Degree CGPA: Min. 2.80 / 4.00 (PoliMi / UniBo recommend 3.10+)",
        entranceExam: "Academic Dossier & Transcript Evaluation (Curricular alignment: Min. 60–80 ECTS in CS/Math)",
        prerequisites: [
          "Recognized 3-4 Year Bachelor's degree (minimum 180 ECTS foreign equivalent)",
          "Strong programming competency in Python, C++, and object-oriented architectures",
          "University admission: some programmes accept English MOI; check the call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka); MOI alone without the university's language verification on Universitaly is high-risk",
          "CIMEA Statement of Comparability or Embassy DOV"
        ]
      },
      phd: {
        eligibleMasters: ["MSc in AI / Data Science / Computer Science", "MSc in Robotics / Automation / Electrical Engineering", "MSc in Applied Mathematics / Computational Physics"],
        fundingMetric: "100% Fully Funded: €1,200–€1,650/month Tax-Free Stipend (MUR Decree 247/2022)",
        selectionProcess: "Stage 1 (Research Proposal & CV Evaluation) + Stage 2 (Online Oral Defense in English)",
        prerequisites: [
          "2-Year Master's Degree (120 ECTS or foreign equivalent; defending by Oct 31 acceptable)",
          "3–5 Page Research Proposal (Progetto di Ricerca) in AI / Robotics",
          "Academic CV (Europass) + 1–2 Reference Letters",
          "No age limit; +50% stipend bonus when conducting research abroad (up to 12 months)",
          "Zero university tuition fee + €1,624/year dedicated research allowance"
        ]
      }
    },
    whyStudyInItaly: {
      description: "Italy is home to CINECA Leonardo in Bologna—ranked the 4th most powerful supercomputer in the world. Leading technical universities (PoliMi, PoliTo, Padua, Pisa, Sapienza) maintain elite robotics laboratories and direct partnerships with European tech leaders.",
      reasons: [
        { icon: "⚡", title: "CINECA Leonardo Supercomputer", desc: "Train complex deep learning models on Europe's premiere AI supercomputer in Bologna." },
        { icon: "🏆", title: "Top-20 European Engineering", desc: "Politecnico di Milano and Politecnico di Torino consistently rank among Europe's top engineering institutions." },
        { icon: "💶", title: "100% Tuition Waiver via DSU", desc: "Regional DSU scholarships provide tuition waiver, housing/meal support, and annual living grant subject to regional ISEE & call rules." }
      ],
      scholarshipInfo: "Regional DSU tuition waiver & living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; subject to regional ISEE & call rules)."
    },
    careerScope: {
      description: "AI and robotics graduates command top starting compensation across Europe's tech, automotive, and industrial automation sectors, with immediate eligibility for the European Blue Card.",
      roles: ["AI / Machine Learning Engineer", "Robotics Software Specialist", "Computer Vision Scientist", "Autonomous Systems Architect", "Applied AI Research Scientist"],
      salaryItaly: "€34,000 – €48,000 / year (Entry to Mid)",
      salaryEurope: "€65,000 – €95,000+ / year (Germany, Netherlands, Switzerland)",
      topHiringSectors: ["Autonomous Automotive (Ferrari, Stellantis)", "Industrial Automation (Comau)", "European Tech & Cloud Consultancy (Reply, Accenture)", "Supercomputing & Research Institutes"]
    },
    workRights: {
      visaType: "Permesso di Soggiorno per Ricerca Lavoro (Job Search Permit)",
      duration: "12 Months Post-Study Work Search Visa",
      stayBackNote: "Graduates are granted a 1-year residence permit to seek full-time employment across the 27 Schengen countries, directly convertible into an EU Blue Card."
    }
  },

  "computer-science": {
    clusterId: "computer-science",
    categoryName: "Computer Science & Software Engineering",
    icon: "💻",
    overview: {
      bachelor: {
        description: "A 3-year undergraduate degree establishing core mastery in software development (Java, C, Python), object-oriented programming, data structures, algorithm design, operating systems, database systems (SQL), and computer networks.",
        coreFocus: ["Software Design & Object-Oriented Programming", "Data Structures & Computational Algorithms", "Operating Systems & Computer Architecture", "Database Management Systems (RDBMS & SQL)", "Web Architectures & Network Protocols"]
      },
      master: {
        description: "An advanced 2-year master's curriculum emphasizing large-scale distributed systems, enterprise cloud architectures, high-performance computing, distributed algorithms, secure software methodologies, and DevOps engineering.",
        coreFocus: ["Distributed Systems & Cloud Computing Architectures", "High-Performance Computing & Parallel Algorithms", "Software Architecture, Microservices & DevOps", "Advanced Network Security & Cryptographic Protocols", "Full-Stack Enterprise Systems & Mobile Architectures"]
      },
      phd: {
        description: "A 3-year doctoral research programme advancing fundamental computer science, distributed consensus, formal verification, quantum algorithms, high-throughput cloud networking, and next-generation programming languages.",
        coreFocus: ["Distributed Consensus & Fault-Tolerant Systems", "Formal Software Verification & Program Analysis", "Quantum Computing & Information Theory", "High-Performance Scalable Cloud Systems", "Autonomous Edge & Pervasive Computing"]
      }
    },
    entryRequirements: {
      bachelor: {
        eligibleStreams: ["HSC Science with Mathematics (Bangladesh)", "GCE A-Levels with Mathematics", "12-Year High School Diploma with Mathematics & Computing"],
        gpaMetric: "High School GPA: Min. 3.00–3.50 / 5.00 in Bangladesh (No university CGPA)",
        entranceExam: "CISIA English TOLC-I (Mathematics, Logic, Sciences) or SAT Reasoning Test",
        prerequisites: [
          "12 years of formal schooling (SSC + HSC or A-Levels in Bangladesh)",
          "University admission language proof: as set by each programme's call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka), unless the university records its language verification on Universitaly",
          "Declaration of Value (DOV) from Embassy of Italy in Dhaka or CIMEA Statement of Comparability"
        ]
      },
      master: {
        eligibleDegrees: ["BSc in Computer Science & Engineering (CSE)", "BSc in Information Technology (IT)", "BSc in Software Engineering", "BSc in EEE / Applied Mathematics with substantial CS coursework"],
        cgpaMetric: "Bachelor's Degree CGPA: Min. 2.70 / 4.00 (Competitive unis: 3.00+)",
        entranceExam: "Academic Dossier Evaluation (Curricular prerequisites: Min. 60–80 ECTS in CS/Math)",
        prerequisites: [
          "Recognized 3-4 Year Bachelor's degree (minimum 180 ECTS foreign equivalent)",
          "Proficiency in Data Structures, Algorithms, OOP, and Database Systems",
          "University admission: some programmes accept English MOI; check the call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka); MOI alone without the university's language verification on Universitaly is high-risk",
          "CIMEA Statement of Comparability or Embassy DOV"
        ]
      },
      phd: {
        eligibleMasters: ["MSc in Computer Science / Software Engineering", "MSc in Computer Engineering / Information Technology", "MSc in Applied Mathematics / Computational Sciences"],
        fundingMetric: "100% Fully Funded: €1,200–€1,650/month Tax-Free Stipend (MUR Decree 247/2022)",
        selectionProcess: "Stage 1 (Research Proposal & CV Evaluation) + Stage 2 (Online Oral Defense in English)",
        prerequisites: [
          "2-Year Master's Degree (120 ECTS or foreign equivalent; defending by Oct 31 acceptable)",
          "3–5 Page Research Proposal (Progetto di Ricerca) in Computer Science",
          "Academic CV + Reference Letters",
          "Zero university tuition fee + €1,624/year dedicated research budget",
          "No age restrictions for enrollment or MUR funding"
        ]
      }
    },
    whyStudyInItaly: {
      description: "Milan, Turin, Rome, and Bologna form northern Italy's thriving tech corridors, hosting European engineering hubs for Amazon, Google, Microsoft, Oracle, Reply, and Leonardo, offering 120 ECTS Bologna-compliant degrees recognized globally.",
      reasons: [
        { icon: "🌐", title: "Thriving Milan & Turin Tech Hubs", desc: "Direct access to enterprise software firms, incubators, and multinational engineering offices in northern Italy." },
        { icon: "🎓", title: "Bologna Accord Global Recognition", desc: "180 ECTS Bachelor's and 120 ECTS Master's accredited across the EU, US, Canada, and UK." },
        { icon: "💰", title: "Zero Financial Burden", desc: "Regional DSU scholarships enable international students to complete their studies free of tuition costs with generous living stipends." }
      ],
      scholarshipInfo: "Regional DSU tuition waiver & living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; subject to regional ISEE & call rules)."
    },
    careerScope: {
      description: "Computer science graduates enjoy zero unemployment and flexible international career mobility across Europe, easily qualifying for skilled worker status and EU Blue Cards upon securing an engineering contract.",
      roles: ["Full-Stack Software Engineer", "Cloud Infrastructure Architect", "DevOps & SRE Engineer", "Backend Systems Engineer", "Technical Solutions Architect"],
      salaryItaly: "€32,000 – €44,000 / year",
      salaryEurope: "€60,000 – €85,000+ / year",
      topHiringSectors: ["Enterprise Software Platforms (SAP, Oracle)", "Fintech & Banking Systems", "Global IT Consulting (Deloitte, Accenture, Capgemini)", "Aerospace & Automotive Embedded Tech"]
    },
    workRights: {
      visaType: "Job Search Residence Permit (Ricerca Lavoro)",
      duration: "12 Months Post-Graduation Extension",
      stayBackNote: "The 1-year post-study residence permit allows you to interview, intern, and transition into full-time employment throughout Italy and the European Union."
    }
  },

  "data-science": {
    clusterId: "data-science",
    categoryName: "Data Science, Big Data & Business Analytics",
    icon: "📊",
    overview: {
      bachelor: {
        description: "A 3-year undergraduate degree combining applied mathematics, probability, statistical computing, programming in Python and R, database querying (SQL), and exploratory data visualization.",
        coreFocus: ["Applied Probability & Statistical Inference", "Python & R Data Analytics Programming", "Relational & NoSQL Database Systems", "Data Wrangling & Exploratory Visualization", "Introductory Predictive Modeling & Machine Learning"]
      },
      master: {
        description: "An advanced 2-year master's curriculum integrating distributed big data computing (Spark, Kafka), advanced statistical machine learning, deep learning, cloud data warehousing, and quantitative decision analysis.",
        coreFocus: ["Big Data Engineering (Spark, Hadoop, Kafka)", "Statistical Machine Learning & Deep Learning", "Cloud Data Warehousing & Modern Data Lakes", "Business Analytics & Quantitative Decision Theory", "Data Governance, Ethics & Executive Storytelling"]
      },
      phd: {
        description: "A 3-year doctoral research programme conducting research in high-dimensional statistics, scalable distributed algorithms, causal inference, graph neural networks, and automated machine learning (AutoML).",
        coreFocus: ["High-Dimensional Statistical Inference", "Causal Discovery & Machine Learning", "Distributed Streaming Analytics Algorithms", "Graph Neural Networks & Complex Network Theory", "Privacy-Preserving & Federated Learning"]
      }
    },
    entryRequirements: {
      bachelor: {
        eligibleStreams: ["HSC Science or Commerce with Mathematics (Bangladesh)", "GCE A-Levels with Mathematics or Statistics", "12-Year High School Diploma with Quantitative Foundations"],
        gpaMetric: "High School GPA: Min. 3.00–3.50 / 5.00 in Bangladesh (No university CGPA)",
        entranceExam: "CISIA English TOLC-I or TOLC-E (Mathematics, Logic) or SAT Reasoning Test",
        prerequisites: [
          "12 years of formal schooling (SSC + HSC or A-Levels in Bangladesh)",
          "University admission language proof: as set by each programme's call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka), unless the university records its language verification on Universitaly",
          "Declaration of Value (DOV) from Embassy of Italy in Dhaka or CIMEA Statement of Comparability"
        ]
      },
      master: {
        eligibleDegrees: ["BSc in CSE / Software Engineering", "BSc in Statistics / Applied Mathematics", "BBA / BSc in Economics or Finance with quantitative focus", "BSc in Industrial or Electrical Engineering"],
        cgpaMetric: "Bachelor's Degree CGPA: Min. 2.75 / 4.00 (Padua / PoliMi: 3.00+)",
        entranceExam: "Academic Dossier Evaluation (Prerequisites: Min. 60–80 ECTS in Math/Stats/CS)",
        prerequisites: [
          "Recognized 3-4 Year Bachelor's degree (minimum 180 ECTS foreign equivalent)",
          "Competency in Python/R, Linear Algebra, Multivariable Calculus, and Probability",
          "University admission: some programmes accept English MOI; check the call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka); MOI alone without the university's language verification on Universitaly is high-risk",
          "CIMEA Statement of Comparability or Embassy DOV"
        ]
      },
      phd: {
        eligibleMasters: ["MSc in Data Science / Big Data", "MSc in Computer Science / Statistics / Applied Mathematics", "MSc in Quantitative Economics / Computational Physics"],
        fundingMetric: "100% Fully Funded: €1,200–€1,650/month Tax-Free Stipend (MUR Decree 247/2022)",
        selectionProcess: "Stage 1 (Research Proposal & CV Evaluation) + Stage 2 (Online Oral Defense in English)",
        prerequisites: [
          "2-Year Master's Degree (120 ECTS or foreign equivalent; defending by Oct 31 acceptable)",
          "3–5 Page Research Proposal in Statistical Data Science or Big Data",
          "Academic CV + Reference Letters",
          "Zero university tuition fee + €1,624/year dedicated research budget",
          "No age restrictions for enrollment or MUR funding"
        ]
      }
    },
    whyStudyInItaly: {
      description: "Emilia-Romagna is recognized as Europe's 'Big Data Valley,' concentrating over 70% of Italy's scientific computing resources. With major European financial institutions and manufacturing conglomerates headquartered in northern Italy, data scientists enjoy high placement rates.",
      reasons: [
        { icon: "🏢", title: "European Big Data Valley", desc: "Bologna Technopole hosts major European weather, astrophysics, and scientific data facilities." },
        { icon: "📈", title: "High Enterprise Demand", desc: "Rapidly recruited by Italian banking giants, luxury automotive firms, and European retail analytics teams." },
        { icon: "🆓", title: "Full DSU Regional Grant", desc: "Eligible for complete fee exemptions, free dormitory housing, and annual cash allowances." }
      ],
      scholarshipInfo: "Eligible for 100% regional tuition exemption + free hostel + €8,000+ yearly living stipend."
    },
    careerScope: {
      description: "Data scientists and big data engineers consistently rank among the most lucrative and sought-after tech professionals across European corporate markets.",
      roles: ["Data Scientist", "Big Data Engineer", "Business Intelligence (BI) Analyst", "Machine Learning Pipeline Engineer", "Quantitative Risk Analyst"],
      salaryItaly: "€34,000 – €46,000 / year",
      salaryEurope: "€65,000 – €92,000 / year",
      topHiringSectors: ["Financial Services & Fintech (UniCredit, Intesa)", "Telecommunications (Vodafone, TIM)", "Fashion & Retail Analytics (Gucci, Prada, Yoox)", "Supply Chain & Logistics Conglomerates"]
    },
    workRights: {
      visaType: "Italian Graduate Job Search Permit",
      duration: "1 Year Schengen Wide",
      stayBackNote: "Provides 12 months to secure full-time professional employment across all 27 Schengen nations, facilitating swift conversion to an EU Blue Card."
    }
  },

  "cybersecurity": {
    clusterId: "cybersecurity",
    categoryName: "Cybersecurity & Information Security",
    icon: "🛡️",
    overview: {
      bachelor: {
        description: "A 3-year undergraduate foundation in computer networks, Linux systems administration, defensive programming, elementary cryptography, web application vulnerabilities, and ethical security concepts.",
        coreFocus: ["Computer Networking Protocols (TCP/IP, Routing)", "Linux Administration & Shell Scripting", "Fundamentals of Cryptography & Public Key Infrastructure", "Web Application Security & OWASP Standards", "Introduction to Ethical Hacking & Defensive Security"]
      },
      master: {
        description: "A specialized 2-year master's curriculum addressing modern cyber defense, penetration testing, applied cryptography, cloud security architecture, ethical hacking, digital forensics, and compliance frameworks.",
        coreFocus: ["Applied Cryptography & Privacy Protocols", "Ethical Hacking & Penetration Testing", "Digital Forensics & Incident Response (DFIR)", "Cloud Infrastructure & Network Hardening", "Threat Intelligence & Risk Governance (NIS2)"]
      },
      phd: {
        description: "A 3-year doctoral research programme conducting research in post-quantum cryptography, hardware security, zero-trust network protocols, automated vulnerability synthesis, and critical infrastructure cyber resilience.",
        coreFocus: ["Post-Quantum Cryptography & Lattice Cryptosystems", "Hardware Security & Side-Channel Analysis", "Automated Binary Analysis & Zero-Day Detection", "Critical Infrastructure & SCADA Defense", "Privacy-Preserving Protocols & Secure Multiparty Computation"]
      }
    },
    entryRequirements: {
      bachelor: {
        eligibleStreams: ["HSC Science with Mathematics (Bangladesh)", "GCE A-Levels with Mathematics", "12-Year High School Diploma with Computer Science"],
        gpaMetric: "High School GPA: Min. 3.00–3.50 / 5.00 in Bangladesh (No university CGPA)",
        entranceExam: "CISIA English TOLC-I (Mathematics, Logic, Sciences) or SAT Reasoning Test",
        prerequisites: [
          "12 years of formal schooling (SSC + HSC or A-Levels in Bangladesh)",
          "University admission language proof: as set by each programme's call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka), unless the university records its language verification on Universitaly",
          "Declaration of Value (DOV) from Embassy of Italy in Dhaka or CIMEA Statement of Comparability"
        ]
      },
      master: {
        eligibleDegrees: ["BSc in CSE / Software Engineering", "BSc in Information Security / Telecommunications", "BSc in EEE / Applied Physics with networking coursework"],
        cgpaMetric: "Bachelor's Degree CGPA: Min. 2.75 / 4.00 (Sapienza / PoliTo: 3.00+)",
        entranceExam: "Academic Dossier Evaluation (Prerequisites: Min. 60–80 ECTS in CS/Networks)",
        prerequisites: [
          "Recognized 3-4 Year Bachelor's degree (minimum 180 ECTS foreign equivalent)",
          "Proficiency in Networking, Operating Systems internals, and Linux shell",
          "University admission: some programmes accept English MOI; check the call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka); MOI alone without the university's language verification on Universitaly is high-risk",
          "CIMEA Statement of Comparability or Embassy DOV"
        ]
      },
      phd: {
        eligibleMasters: ["MSc in Cybersecurity / Information Security", "MSc in Computer Science / Telecommunication Engineering", "MSc in Applied Mathematics / Cryptography"],
        fundingMetric: "100% Fully Funded: €1,200–€1,650/month Tax-Free Stipend (MUR Decree 247/2022)",
        selectionProcess: "Stage 1 (Research Proposal & CV Evaluation) + Stage 2 (Online Oral Defense in English)",
        prerequisites: [
          "2-Year Master's Degree (120 ECTS or foreign equivalent; defending by Oct 31 acceptable)",
          "3–5 Page Research Proposal in Cryptography, Network Defense, or System Security",
          "Academic CV + Reference Letters",
          "Zero university tuition fee + €1,624/year dedicated research budget",
          "No age restrictions for enrollment or MUR funding"
        ]
      }
    },
    whyStudyInItaly: {
      description: "With the European Union's NIS2 cybersecurity directive and the expansion of Italy's National Cybersecurity Agency (ACN), Italian universities are at the forefront of European defense research and public-private security partnerships.",
      reasons: [
        { icon: "🔒", title: "National Cyber Security Ecosystem", desc: "Leading research laboratories partnered with the Italian Cyber Security Agency and defense agencies." },
        { icon: "💼", title: "Zero Global Unemployment", desc: "An acute talent shortage across the European Union guarantees immediate career opportunities for qualified cyber specialists." },
        { icon: "💶", title: "Full Regional Scholarships", desc: "Complete tuition coverage and substantial annual living grants through regional student welfare bodies." }
      ],
      scholarshipInfo: "Regional DSU tuition waiver & living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; subject to regional ISEE & call rules)."
    },
    careerScope: {
      description: "Cybersecurity professionals enjoy exceptional compensation, rapid career progression, and priority employment visa processing across European member states.",
      roles: ["Cybersecurity Specialist", "Security Operations Center (SOC) Analyst", "Penetration Tester / Ethical Hacker", "Cloud Security Architect", "Information Security Officer (CISO track)"],
      salaryItaly: "€36,000 – €50,000 / year",
      salaryEurope: "€70,000 – €105,000+ / year",
      topHiringSectors: ["Defense & Aerospace (Leonardo, Thales)", "Banking & FinTech Infrastructure", "European Cybersecurity Consultancies", "Government Critical Infrastructure Agencies"]
    },
    workRights: {
      visaType: "Italian Stay Back Work Permit",
      duration: "1 Year Search Period",
      stayBackNote: "Because cybersecurity is classified as an EU shortage occupation, graduates typically receive immediate corporate sponsorship and residency conversion."
    }
  },

  "mechanical-aerospace": {
    clusterId: "mechanical-aerospace",
    categoryName: "Mechanical, Automotive & Aerospace Engineering",
    icon: "🏎️",
    overview: {
      bachelor: {
        description: "A 3-year undergraduate curriculum establishing core mechanical engineering principles: engineering mechanics, thermodynamics, fluid statics, material science, computer-aided drafting (CAD), manufacturing processes, and machine elements.",
        coreFocus: ["Statics, Dynamics & Mechanics of Materials", "Engineering Thermodynamics & Heat Transfer", "Computer-Aided Drafting (CAD & 3D Modeling)", "Materials Science & Metallurgy", "Manufacturing Technology & Quality Control"]
      },
      master: {
        description: "Mechanical, automotive, and aerospace engineering represent Italy's proudest industrial heritage. The curriculum integrates advanced thermodynamics, finite element analysis (CAD/CAE), computational fluid dynamics (CFD), Formula 1 racecar dynamics, hybrid electric powertrains, structural mechatronics, and aerospace orbital propulsion.",
        coreFocus: ["Automotive Powertrain & Hybrid Electric Vehicles", "Advanced CAD/CAE Finite Element Analysis", "Aerospace Structures & Orbital Mechanics", "Mechatronics & Real-Time Control Systems", "Industrial Manufacturing & Advanced Materials"]
      },
      phd: {
        description: "A 3-year doctoral research programme conducting research in aerodynamics, hypersonic combustion, lightweight composite materials, additive manufacturing, space robotics, and green hydrogen propulsion.",
        coreFocus: ["Hypersonic Aerodynamics & Orbital Propulsion", "Advanced Composite Lightweight Materials", "Metal Additive Manufacturing (3D Printing)", "Autonomous Vehicle Control & Teleoperation", "Green Hydrogen & Clean Energy Engines"]
      }
    },
    entryRequirements: {
      bachelor: {
        eligibleStreams: ["HSC Science with Mathematics, Physics & Chemistry (Bangladesh)", "GCE A-Levels with Mathematics and Physics", "12-Year High School Diploma with Senior Physics & Calculus"],
        gpaMetric: "High School GPA: Min. 3.20–3.50 / 5.00 in Bangladesh (No university CGPA)",
        entranceExam: "CISIA English TOLC-I (Mathematics, Logic, Sciences) or SAT Reasoning Test",
        prerequisites: [
          "12 years of formal schooling (SSC + HSC or A-Levels in Bangladesh)",
          "University admission language proof: as set by each programme's call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka), unless the university records its language verification on Universitaly",
          "Declaration of Value (DOV) from Embassy of Italy in Dhaka or CIMEA Statement of Comparability"
        ]
      },
      master: {
        eligibleDegrees: ["BSc in Mechanical Engineering", "BSc in Aeronautical / Aerospace Engineering", "BSc in Mechatronics / Automotive Engineering", "BSc in Industrial & Production Engineering (IPE)"],
        cgpaMetric: "Bachelor's Degree CGPA: Min. 2.80 / 4.00 (PoliTo / PoliMi: 3.10+)",
        entranceExam: "Academic Dossier Evaluation (Prerequisites: Min. 60–80 ECTS in Mechanics/Thermo)",
        prerequisites: [
          "Recognized 3-4 Year Bachelor's degree (minimum 180 ECTS foreign equivalent)",
          "Proficiency in Thermodynamics, Fluid Mechanics, CAD software (SolidWorks/CATIA)",
          "University admission: some programmes accept English MOI; check the call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka); MOI alone without the university's language verification on Universitaly is high-risk",
          "CIMEA Statement of Comparability or Embassy DOV"
        ]
      },
      phd: {
        eligibleMasters: ["MSc in Mechanical / Aerospace / Automotive Engineering", "MSc in Mechatronics / Materials Engineering", "MSc in Energy Engineering / Applied Mechanics"],
        fundingMetric: "100% Fully Funded: €1,200–€1,650/month Tax-Free Stipend (MUR Decree 247/2022)",
        selectionProcess: "Stage 1 (Research Proposal & CV Evaluation) + Stage 2 (Online Oral Defense in English)",
        prerequisites: [
          "2-Year Master's Degree (120 ECTS or foreign equivalent; defending by Oct 31 acceptable)",
          "3–5 Page Research Proposal in Propulsion, Aerodynamics, or Materials",
          "Academic CV + Reference Letters",
          "Zero university tuition fee + €1,624/year dedicated research budget",
          "No age restrictions for enrollment or MUR funding"
        ]
      }
    },
    whyStudyInItaly: {
      description: "Italy is the global epicenter of supercar and performance engineering. Emilia-Romagna's 'Motor Valley' hosts Ferrari, Lamborghini, Maserati, Ducati, Dallara, and Pagani, providing direct student internships through the MUNER university consortium. Turin and Naples house aerospace giants Leonardo and Avio Aero.",
      reasons: [
        { icon: "🏎️", title: "Direct Ties to Motor Valley", desc: "Collaborate directly with Ferrari, Lamborghini, Maserati, and Ducati through university racing projects and internships." },
        { icon: "🚀", title: "Aerospace Epicenter in Turin & Naples", desc: "Close ties with Leonardo, Thales Alenia Space, and the European Space Agency (ESA)." },
        { icon: "💯", title: "100% Scholarship + Campus Living", desc: "Full regional DSU scholarship coverage including accommodation and canteen benefits." }
      ],
      scholarshipInfo: "Regional DSU tuition waiver & living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; subject to regional ISEE & call rules)."
    },
    careerScope: {
      description: "Italian mechanical and aerospace degrees enjoy extraordinary prestige throughout Europe and North America, positioning graduates for leadership roles in motorsports, automotive OEMs, and aerospace programs.",
      roles: ["Automotive Design Engineer", "Aerospace Systems Specialist", "CFD / Aerodynamics Engineer", "Powertrain Development Engineer", "Robotics & Automation Project Lead"],
      salaryItaly: "€32,000 – €46,000 / year",
      salaryEurope: "€62,000 – €90,000 / year (Germany, France, UK)",
      topHiringSectors: ["Automotive Giants (Ferrari, Lamborghini, Stellantis, Ducati)", "Aerospace & Defense (Leonardo, Airbus)", "Formula 1 & Motorsports Teams", "Precision Industrial Machinery"]
    },
    workRights: {
      visaType: "Italian Graduate Stay-Back Permit",
      duration: "1 Year (Convertible to EU Blue Card)",
      stayBackNote: "Graduates register directly with the Italian Order of Engineers and transition smoothly into full European work permits upon signing an employment agreement."
    }
  },

  "electrical-electronics": {
    clusterId: "electrical-electronics",
    categoryName: "Electrical, Electronics & Telecommunications",
    icon: "⚡",
    overview: {
      bachelor: {
        description: "A 3-year undergraduate foundation in circuit analysis, analog and digital electronics, electromagnetism, signals and systems, microcontrollers, electric machines, and power distribution basics.",
        coreFocus: ["Electric Circuit Theory & Network Analysis", "Digital Electronics & Logic Design", "Electromagnetic Fields & Wave Propagation", "Signals, Systems & Linear Transformations", "Electrical Machines & Basic Power Distribution"]
      },
      master: {
        description: "Focuses on semiconductor physics, microelectronics VLSI circuit design, optical communications, RF & microwave engineering, 5G/6G wireless networks, embedded microcontrollers, and high-efficiency power electronics for smart energy grids.",
        coreFocus: ["VLSI Microchip & Integrated Circuit Design", "Semiconductor Physics & Nanotechnology", "5G/6G Wireless Telecommunications", "Embedded Firmware & IoT Sensing Systems", "Power Electronics & Renewable Grid Integration"]
      },
      phd: {
        description: "A 3-year doctoral research programme conducting research in wide-bandgap semiconductors (SiC, GaN), photonic integrated circuits, terahertz communications, neuromorphic hardware, and smart microgrids.",
        coreFocus: ["Wide-Bandgap Power Semiconductors (SiC & GaN)", "Silicon Photonics & Optical Interconnects", "Terahertz & Sub-Terahertz 6G Communications", "Neuromorphic Circuit Architectures", "Decentralized Smart Microgrid Control"]
      }
    },
    entryRequirements: {
      bachelor: {
        eligibleStreams: ["HSC Science with Mathematics & Physics (Bangladesh)", "GCE A-Levels with Mathematics and Physics", "12-Year High School Diploma with Senior Mathematics & Physics"],
        gpaMetric: "High School GPA: Min. 3.00–3.50 / 5.00 in Bangladesh (No university CGPA)",
        entranceExam: "CISIA English TOLC-I (Mathematics, Logic, Sciences) or SAT Reasoning Test",
        prerequisites: [
          "12 years of formal schooling (SSC + HSC or A-Levels in Bangladesh)",
          "University admission language proof: as set by each programme's call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka), unless the university records its language verification on Universitaly",
          "Declaration of Value (DOV) from Embassy of Italy in Dhaka or CIMEA Statement of Comparability"
        ]
      },
      master: {
        eligibleDegrees: ["BSc in Electrical & Electronic Engineering (EEE)", "BSc in Electronics & Communication Engineering (ECE)", "BSc in Telecommunication Engineering", "BSc in Applied Physics / Electronic Science"],
        cgpaMetric: "Bachelor's Degree CGPA: Min. 2.75 / 4.00 (PoliMi / PoliTo: 3.00+)",
        entranceExam: "Academic Dossier Evaluation (Prerequisites: Min. 60–80 ECTS in Circuits/Signals)",
        prerequisites: [
          "Recognized 3-4 Year Bachelor's degree (minimum 180 ECTS foreign equivalent)",
          "Foundation in Circuit Theory, Signals and Systems, and Semiconductor Physics",
          "University admission: some programmes accept English MOI; check the call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka); MOI alone without the university's language verification on Universitaly is high-risk",
          "CIMEA Statement of Comparability or Embassy DOV"
        ]
      },
      phd: {
        eligibleMasters: ["MSc in Electrical / Electronic Engineering", "MSc in Telecommunication Engineering", "MSc in Microelectronics / Applied Physics"],
        fundingMetric: "100% Fully Funded: €1,200–€1,650/month Tax-Free Stipend (MUR Decree 247/2022)",
        selectionProcess: "Stage 1 (Research Proposal & CV Evaluation) + Stage 2 (Online Oral Defense in English)",
        prerequisites: [
          "2-Year Master's Degree (120 ECTS or foreign equivalent; defending by Oct 31 acceptable)",
          "3–5 Page Research Proposal in Microelectronics, Photonics, or Telecom",
          "Academic CV + Reference Letters",
          "Zero university tuition fee + €1,624/year dedicated research budget",
          "No age restrictions for enrollment or MUR funding"
        ]
      }
    },
    whyStudyInItaly: {
      description: "Italy is home to STMicroelectronics—one of the world's largest semiconductor innovators—with major R&D and fabrication complexes in Catania and Milan. As the historic home of Guglielmo Marconi, Italy also remains a global leader in wireless communications.",
      reasons: [
        { icon: "🔬", title: "European Semiconductor Silicon Hub", desc: "Significant investments by STMicroelectronics and Intel make Italy an ideal hub for microchip careers." },
        { icon: "📡", title: "Historic Telecom Pioneer", desc: "World-class research in 5G/6G cellular protocols, optical networks, and satellite communications." },
        { icon: "💰", title: "Zero Tuition via DSU", desc: "Full tuition waiver and substantial annual living grants for qualified international students." }
      ],
      scholarshipInfo: "Regional DSU tuition waiver & living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; subject to regional ISEE & call rules)."
    },
    careerScope: {
      description: "The global hardware and microchip surge has made electronics and RF engineers some of the most sought-after technical experts across the European continent.",
      roles: ["VLSI Design Engineer", "Semiconductor Process Engineer", "Embedded Systems Firmware Developer", "Telecommunications Network Architect", "RF & Hardware Validation Specialist"],
      salaryItaly: "€32,000 – €45,000 / year",
      salaryEurope: "€62,000 – €88,000 / year",
      topHiringSectors: ["Semiconductor Giants (STMicroelectronics, Infineon)", "Telecommunications Operators & Vendors (Ericsson, Nokia)", "Automotive Electronics (Bosch, Marelli)", "Renewable Energy Grid Management"]
    },
    workRights: {
      visaType: "Italian 1-Year Job Search Permit",
      duration: "12 Months Post-Graduation",
      stayBackNote: "Enables graduates to pursue roles throughout Schengen Europe and transition effortlessly into EU Blue Card residence permits."
    }
  },

  "civil-environmental": {
    clusterId: "civil-environmental",
    categoryName: "Civil, Structural & Environmental Engineering",
    icon: "🌉",
    overview: {
      bachelor: {
        description: "A 3-year undergraduate foundation in statics, structural mechanics, surveying, hydraulics, soil mechanics, concrete technology, construction materials, and environmental engineering fundamentals.",
        coreFocus: ["Statics, Solid Mechanics & Strength of Materials", "Engineering Surveying & Geomatics", "Fluid Mechanics & Open Channel Hydraulics", "Soil Mechanics & Geotechnical Engineering", "Reinforced Concrete & Construction Materials"]
      },
      master: {
        description: "Delivers comprehensive master's-level training in structural design, earthquake-resistant seismic engineering, long-span bridge and tunnel geotechnical works, green building certification, environmental impact mitigation, and sustainable water management.",
        coreFocus: ["Earthquake & Seismic Resistant Structural Design", "Megastructure Bridge & Tunnel Geotechnics", "Environmental Impact Mitigation & Green Building", "Hydrology, Coastal & Water Resource Management", "Smart Cities & Urban Resilience Engineering"]
      },
      phd: {
        description: "A 3-year doctoral research programme conducting research in seismic retrofitting of historic masonry, smart resilient structures, climate adaptation hydrology, computational geomechanics, and sustainable low-carbon cements.",
        coreFocus: ["Seismic Vulnerability & Historic Masonry Protection", "Computational Geotechnics & Slope Stability", "Climate-Resilient Urban Hydrological Modeling", "Low-Carbon Geopolymers & Circular Construction", "Structural Health Monitoring with Fiber Optics"]
      }
    },
    entryRequirements: {
      bachelor: {
        eligibleStreams: ["HSC Science with Mathematics & Physics (Bangladesh)", "GCE A-Levels with Mathematics and Physics", "12-Year High School Diploma with Senior Mathematics"],
        gpaMetric: "High School GPA: Min. 3.00–3.50 / 5.00 in Bangladesh (No university CGPA)",
        entranceExam: "CISIA English TOLC-I (Mathematics, Logic, Sciences) or SAT Reasoning Test",
        prerequisites: [
          "12 years of formal schooling (SSC + HSC or A-Levels in Bangladesh)",
          "University admission language proof: as set by each programme's call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka), unless the university records its language verification on Universitaly",
          "Declaration of Value (DOV) from Embassy of Italy in Dhaka or CIMEA Statement of Comparability"
        ]
      },
      master: {
        eligibleDegrees: ["BSc in Civil Engineering", "BSc in Environmental Engineering", "BSc in Water Resources Engineering", "BSc in Building / Structural Engineering"],
        cgpaMetric: "Bachelor's Degree CGPA: Min. 2.70 / 4.00 (PoliMi / Bologna: 3.00+)",
        entranceExam: "Academic Dossier Evaluation (Prerequisites: Min. 60–80 ECTS in Civil/Structures)",
        prerequisites: [
          "Recognized 3-4 Year Bachelor's degree (minimum 180 ECTS foreign equivalent)",
          "Solid Mechanics, Fluid Mechanics, Structural Analysis, Geotechnics",
          "University admission: some programmes accept English MOI; check the call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka); MOI alone without the university's language verification on Universitaly is high-risk",
          "CIMEA Statement of Comparability or Embassy DOV"
        ]
      },
      phd: {
        eligibleMasters: ["MSc in Civil / Structural Engineering", "MSc in Environmental Engineering", "MSc in Geotechnical / Hydraulic Engineering"],
        fundingMetric: "100% Fully Funded: €1,200–€1,650/month Tax-Free Stipend (MUR Decree 247/2022)",
        selectionProcess: "Stage 1 (Research Proposal & CV Evaluation) + Stage 2 (Online Oral Defense in English)",
        prerequisites: [
          "2-Year Master's Degree (120 ECTS or foreign equivalent; defending by Oct 31 acceptable)",
          "3–5 Page Research Proposal in Seismic Design, Geotechnics, or Water",
          "Academic CV + Reference Letters",
          "Zero university tuition fee + €1,624/year dedicated research budget",
          "No age restrictions for enrollment or MUR funding"
        ]
      }
    },
    whyStudyInItaly: {
      description: "From ancient Roman aqueducts and the Colosseum to modern record-breaking alpine tunnels and high-speed rail viaducts, Italy is celebrated worldwide for monumental engineering. Italian general contractor Webuild is an undisputed global infrastructure builder.",
      reasons: [
        { icon: "🏛️", title: "Centuries of Engineering Mastery", desc: "Study structural preservation and seismic resilience in the birthplace of classical civil engineering." },
        { icon: "🌍", title: "Global Infrastructure Mega-Builders", desc: "Webuild (Salini Impregilo) constructs world-renowned mega-tunnels, dams, and metro systems globally." },
        { icon: "💶", title: "Full DSU Scholarship Coverage", desc: "Complete exemption from tuition fees, subsidized student housing, and annual living stipends." }
      ],
      scholarshipInfo: "Regional DSU tuition waiver & living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; subject to regional ISEE & call rules)."
    },
    careerScope: {
      description: "With the European Union's monumental green transition and infrastructure renewal programs, civil and environmental engineers enjoy consistent career stability and competitive compensation.",
      roles: ["Structural Design Engineer", "BIM Specialist / Project Manager", "Geotechnical Consultant", "Environmental Sustainability Auditor", "Water Resources Project Lead"],
      salaryItaly: "€28,000 – €40,000 / year",
      salaryEurope: "€55,000 – €78,000 / year",
      topHiringSectors: ["Global Mega-Contractors (Webuild, Astaldi)", "Multinational Engineering Consultancies (Arup, Mott MacDonald)", "Environmental Protection Agencies", "Municipal Infrastructure Authorities"]
    },
    workRights: {
      visaType: "Italian Stay Back Permit (Ricerca Lavoro)",
      duration: "1 Year Post-Study",
      stayBackNote: "Direct eligibility to sit for the state licensing exam and practice as a certified professional engineer throughout the European Union."
    }
  },

  "biomedical-biotech": {
    clusterId: "biomedical-biotech",
    categoryName: "Biomedical Engineering, Biotechnology & Bioinformatics",
    icon: "🧬",
    overview: {
      bachelor: {
        description: "A 3-year undergraduate foundation linking biological sciences with engineering principles: organic chemistry, biochemistry, cell biology, human physiology, biosignals, biomechanics, and introductory bioinstrumentation.",
        coreFocus: ["General & Organic Chemistry Foundations", "Cell Biology, Genetics & Microbiology", "Biomechanics & Human Physiology", "Bio-signals & Electronic Instrumentation", "Introductory Bioinformatics & Python Scripting"]
      },
      master: {
        description: "An advanced interdisciplinary curriculum linking medical device innovation (MRI, pacemakers, neural prosthetics, biosensors), cellular and molecular biotechnology, drug delivery technologies, and computational bioinformatics algorithms.",
        coreFocus: ["Medical Device Instrumentation & Biomechanics", "Molecular Biotechnology & Cell Engineering", "Bioinformatics & Computational Genomics", "Biomaterials & Tissue Engineering", "Clinical Data Analysis & Biopharma Regulatory"]
      },
      phd: {
        description: "A 3-year doctoral research programme conducting research in CRISPR gene editing, organ-on-a-chip microfluidics, neural interfaces, biomimetic implants, and computational structural biology.",
        coreFocus: ["Microfluidics & Organ-on-a-Chip Systems", "CRISPR & Gene Therapy Technologies", "Advanced Bioresorbable Nanomaterials", "Neural Engineering & Brain-Computer Interfaces", "Structural Bioinformatics & Computational Drug Design"]
      }
    },
    entryRequirements: {
      bachelor: {
        eligibleStreams: ["HSC Science with Biology, Chemistry & Physics (Bangladesh)", "GCE A-Levels with Biology & Chemistry", "12-Year High School Diploma with Pre-Med or Biological Sciences"],
        gpaMetric: "High School GPA: Min. 3.20–3.50 / 5.00 in Bangladesh (No university CGPA)",
        entranceExam: "CISIA English TOLC-I or TOLC-F (Biology, Chemistry, Math, Physics) or SAT",
        prerequisites: [
          "12 years of formal schooling (SSC + HSC or A-Levels in Bangladesh)",
          "University admission language proof: as set by each programme's call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka), unless the university records its language verification on Universitaly",
          "Declaration of Value (DOV) from Embassy of Italy in Dhaka or CIMEA Statement of Comparability"
        ]
      },
      master: {
        eligibleDegrees: ["BSc in Biomedical Engineering", "BSc in Biotechnology / Genetic Engineering", "BSc in Pharmacy / Biochemistry / Microbiology", "BSc in CSE (for Bioinformatics tracks)"],
        cgpaMetric: "Bachelor's Degree CGPA: Min. 2.80 / 4.00 (PoliMi / UniBo: 3.00+)",
        entranceExam: "Academic Dossier Evaluation (Prerequisites: Min. 60–80 ECTS in Bio/Eng)",
        prerequisites: [
          "Recognized 3-4 Year Bachelor's degree (minimum 180 ECTS foreign equivalent)",
          "Physiology, Cell Biology, Biomaterials, and basic programming (Python/MATLAB)",
          "University admission: some programmes accept English MOI; check the call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka); MOI alone without the university's language verification on Universitaly is high-risk",
          "CIMEA Statement of Comparability or Embassy DOV"
        ]
      },
      phd: {
        eligibleMasters: ["MSc in Biomedical Engineering / Biotechnology", "MSc in Bioinformatics / Molecular Biology", "MSc in Pharmacy / Chemical Engineering"],
        fundingMetric: "100% Fully Funded: €1,200–€1,650/month Tax-Free Stipend (MUR Decree 247/2022)",
        selectionProcess: "Stage 1 (Research Proposal & CV Evaluation) + Stage 2 (Online Oral Defense in English)",
        prerequisites: [
          "2-Year Master's Degree (120 ECTS or foreign equivalent; defending by Oct 31 acceptable)",
          "3–5 Page Research Proposal in Bioengineering, Genomics, or Biopharma",
          "Academic CV + Reference Letters",
          "Zero university tuition fee + €1,624/year dedicated research budget",
          "No age restrictions for enrollment or MUR funding"
        ]
      }
    },
    whyStudyInItaly: {
      description: "Emilia-Romagna's Mirandola Biomedical District is Europe's largest and the world's 3rd largest medical device cluster, concentrating over 100 specialized healthcare multinationals. Siena hosts one of Europe's premier vaccine research complexes (GSK Vaccines).",
      reasons: [
        { icon: "💉", title: "Mirandola Biomedical Cluster", desc: "Europe's foremost medical device manufacturing hub, offering unparalleled internship and clinical placement paths." },
        { icon: "🔬", title: "Siena Vaccine Valley", desc: "World-class vaccine and biopharmaceutical R&D centers located in Tuscany." },
        { icon: "💶", title: "Full DSU Scholarship Coverage", desc: "100% tuition waiver, campus housing, and annual cash allowances through regional student welfare agencies." }
      ],
      scholarshipInfo: "Regional DSU tuition waiver & living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; subject to regional ISEE & call rules)."
    },
    careerScope: {
      description: "Graduates are snapped up by European healthcare innovators, clinical contract research organizations (CROs), and multinational biopharmaceutical laboratories.",
      roles: ["Biomedical Device Development Engineer", "Bioinformatics Computational Scientist", "Clinical Research Associate (CRA)", "Bioprocess Development Specialist", "Quality & Regulatory Affairs Officer"],
      salaryItaly: "€30,000 – €44,000 / year",
      salaryEurope: "€60,000 – €88,000 / year (Switzerland, Germany, Denmark)",
      topHiringSectors: ["Global Medical Devices (Medtronic, Baxter, Bellco)", "Pharmaceutical Companies (Novartis, Menarini, GSK)", "Genomics Sequencing Centers", "Hospital Clinical Engineering Departments"]
    },
    workRights: {
      visaType: "Italian Graduate Work Search Permit",
      duration: "1 Year Schengen Extension",
      stayBackNote: "Enables international graduates to secure employment and convert to long-term European work permits in biotechnology hubs."
    }
  },

  "medicine-pharmacy": {
    clusterId: "medicine-pharmacy",
    categoryName: "Medicine & Surgery (IMAT), Pharmacy & Healthcare",
    icon: "🩺",
    overview: {
      bachelor: {
        description: "Prestigious 6-year single-cycle Medicine & Surgery degrees (Laurea Magistrale a Ciclo Unico) taught 100% in English (entry via national IMAT exam), or 3-year bachelor's degrees in nursing, physiotherapy, and clinical sciences.",
        coreFocus: ["Human Anatomy, Histology & Medical Genetics", "Medical Biochemistry & Cellular Physiology", "Pathology, Microbiology & Immunology", "Clinical Diagnostics & Basic Pharmacology", "Supervised Clinical Hospital Clerkships & Wards"]
      },
      master: {
        description: "Advanced clinical specialization in internal medicine, general surgery, pediatric care, emergency diagnostics, and master's degrees in pharmaceutical sciences, drug discovery, and biotechnology.",
        coreFocus: ["Internal Medicine, Cardiology & Oncology", "General & Minimally Invasive Surgery", "Advanced Pharmacology & Toxicology", "Hospital Clinical Rotations & Patient Management", "Public Health, Epidemiology & Global Health Policy"]
      },
      phd: {
        description: "A 3-year doctoral research programme in translational medicine, oncology, neurosciences, clinical pharmacology, immunology, and regenerative medicine inside historic Italian university clinics.",
        coreFocus: ["Translational Oncology & Targeted Therapeutics", "Neurodegenerative Diseases & Synaptic Plasticity", "Immunotherapy & Vaccine Mechanisms", "Clinical Pharmacokinetics & Drug Modeling", "Regenerative Stem Cell Therapeutics"]
      }
    },
    entryRequirements: {
      bachelor: {
        eligibleStreams: ["HSC Science with Biology, Chemistry & Physics (Bangladesh)", "GCE A-Levels with Biology and Chemistry", "12-Year High School Diploma with Pre-Med Sciences"],
        gpaMetric: "High School GPA: Min. 3.50–4.00 / 5.00 + Competitive IMAT Score (40–55+ / 90)",
        entranceExam: "National IMAT (International Medical Admissions Test - 60 Questions: Biology, Chem, Phys/Math, Logic)",
        prerequisites: [
          "12 years of formal schooling (SSC + HSC or A-Levels in Bangladesh)",
          "University admission language proof: as set by each programme's call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka), unless the university records its language verification on Universitaly",
          "Declaration of Value (DOV) from Embassy of Italy in Dhaka or CIMEA Statement of Comparability"
        ]
      },
      master: {
        eligibleDegrees: ["Bachelor of Pharmacy (BPharm)", "BSc in Chemistry / Biochemistry / Microbiology", "BSc in Medical Laboratory Science / Clinical Sciences"],
        cgpaMetric: "Bachelor's Degree CGPA: Min. 2.80 / 4.00 (Competitive unis: 3.00+)",
        entranceExam: "Academic Dossier Evaluation (Prerequisites: Min. 60–80 ECTS in Pharma/Chem/Bio)",
        prerequisites: [
          "Recognized 3-4 Year Bachelor's degree (minimum 180 ECTS foreign equivalent)",
          "Organic Chemistry, Pharmacology, Biochemistry, and Lab Techniques",
          "University admission: some programmes accept English MOI; check the call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka); MOI alone without the university's language verification on Universitaly is high-risk",
          "CIMEA Statement of Comparability or Embassy DOV"
        ]
      },
      phd: {
        eligibleMasters: ["Medical Degree (MD / MBBS / Laurea in Medicina)", "MSc in Pharmacy / Pharmacology", "MSc in Biomedical Sciences / Molecular Medicine"],
        fundingMetric: "100% Fully Funded: €1,200–€1,650/month Tax-Free Stipend (MUR Decree 247/2022)",
        selectionProcess: "Stage 1 (Research Proposal & CV Evaluation) + Stage 2 (Online Oral Defense in English)",
        prerequisites: [
          "Recognized Master's Degree or Medical Degree (120 ECTS or MBBS equivalent)",
          "3–5 Page Clinical or Translational Research Proposal",
          "Academic CV + Reference Letters",
          "Zero university tuition fee + €1,624/year dedicated research budget",
          "No age restrictions for enrollment or MUR funding"
        ]
      }
    },
    whyStudyInItaly: {
      description: "Italian medical education offers a direct, universally accredited Medical Doctor (MD) license recognized throughout all 27 EU member states, the UK, the US (ECFMG), and Canada, with tuition fully covered by regional DSU scholarships.",
      reasons: [
        { icon: "🩺", title: "Direct EU Medical License", desc: "Graduates are automatically licensed to practice medicine across the European Union without additional qualifying exams." },
        { icon: "🏥", title: "Historic University Hospitals", desc: "Clinical rotations inside historic teaching hospitals in Padua, Bologna, Milan, Rome, and Naples." },
        { icon: "💰", title: "Complete Free Education via DSU", desc: "Need-based regional scholarships cover full tuition fees and provide annual living allowances." }
      ],
      scholarshipInfo: "Regional DSU tuition waiver & living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; subject to regional ISEE & call rules)."
    },
    careerScope: {
      description: "Medical doctors and clinical pharmacists enjoy virtually 100% job placement, with immediate pathways into residency training or clinical practice across the EU.",
      roles: ["Medical Doctor / Resident Physician", "Clinical Pharmacologist", "Pharmaceutical Formulation Scientist", "Hospital Medical Officer", "Regulatory Affairs Medical Director"],
      salaryItaly: "€38,000 – €55,000 / year (Resident / Specialist)",
      salaryEurope: "€75,000 – €125,000+ / year (Germany, UK, Ireland, France)",
      topHiringSectors: ["European National Health Services (SSN, NHS)", "Global Pharmaceutical Corporations (Roche, Sanofi, Pfizer)", "Clinical Research Organizations (CRO)", "Academic University Medical Centers"]
    },
    workRights: {
      visaType: "Italian Stay Back & Medical License Recognition",
      duration: "Automatic Medical Registration",
      stayBackNote: "Direct registration with the Italian Medical Council enables seamless employment across public healthcare systems and clinical research facilities."
    }
  },

  "business-management": {
    clusterId: "business-management",
    categoryName: "Business Administration, Management & Marketing",
    icon: "💼",
    overview: {
      bachelor: {
        description: "A 3-year undergraduate curriculum establishing core competencies in business administration, financial and managerial accounting, marketing principles, organizational behavior, business law, and micro/macroeconomics.",
        coreFocus: ["Principles of Management & Organization", "Financial Accounting & Business Statistics", "Principles of Marketing & Consumer Behavior", "Corporate Law & Business Ethics", "Microeconomics, Macroeconomics & International Trade"]
      },
      master: {
        description: "A dynamic 2-year master's curriculum covering corporate strategy, international negotiations, global supply chains, luxury brand marketing, business transformation, and venture capital entrepreneurship.",
        coreFocus: ["Strategic Corporate Leadership & Negotiation", "Global Supply Chain & Logistics Operations", "Luxury & Brand Marketing Management", "Digital Business Transformation & E-commerce", "Entrepreneurship & Venture Capital Funding"]
      },
      phd: {
        description: "A 3-year doctoral research programme conducting empirical research in organizational behavior, corporate governance, sustainable business models, supply chain resilience, and innovation management.",
        coreFocus: ["Strategic Management & Dynamic Capabilities", "Sustainable Supply Chain & Circular Economy Models", "Consumer Decision Making & Digital Marketing Theory", "Corporate Governance & Executive Compensation", "Technology Entrepreneurship & Ecosystem Dynamics"]
      }
    },
    entryRequirements: {
      bachelor: {
        eligibleStreams: ["HSC Commerce, Science, or Humanities with Mathematics (Bangladesh)", "GCE A-Levels with Business, Economics, or Mathematics", "12-Year High School Diploma with Quantitative Foundations"],
        gpaMetric: "High School GPA: Min. 3.00–3.50 / 5.00 in Bangladesh (No university CGPA)",
        entranceExam: "CISIA English TOLC-E (Logic, Reading Comprehension, Mathematics) or SAT",
        prerequisites: [
          "12 years of formal schooling (SSC + HSC or A-Levels in Bangladesh)",
          "University admission language proof: as set by each programme's call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka), unless the university records its language verification on Universitaly",
          "Declaration of Value (DOV) from Embassy of Italy in Dhaka or CIMEA Statement of Comparability"
        ]
      },
      master: {
        eligibleDegrees: ["BBA / Bachelor in Business Studies / Commerce", "BSc in Engineering (aiming for Management Engineering)", "BSc in Economics / International Business", "Bachelor in Social Sciences / Communications"],
        cgpaMetric: "Bachelor's Degree CGPA: Min. 2.70 / 4.00 (Bologna / Ca' Foscari: 3.00+)",
        entranceExam: "Academic Dossier Evaluation (Prerequisites: Min. 50–60 ECTS in Business/Econ/Stats)",
        prerequisites: [
          "Recognized 3-4 Year Bachelor's degree (minimum 180 ECTS foreign equivalent)",
          "Foundations of Management, Marketing, and Accounting",
          "University admission: some programmes accept English MOI; check the call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka); MOI alone without the university's language verification on Universitaly is high-risk",
          "CIMEA Statement of Comparability or Embassy DOV"
        ]
      },
      phd: {
        eligibleMasters: ["Master of Business Administration (MBA / MPhil)", "MSc in Management / International Business", "MSc in Marketing / Supply Chain / Economics"],
        fundingMetric: "100% Fully Funded: €1,200–€1,650/month Tax-Free Stipend (MUR Decree 247/2022)",
        selectionProcess: "Stage 1 (Research Proposal & CV Evaluation) + Stage 2 (Online Oral Defense in English)",
        prerequisites: [
          "2-Year Master's Degree (120 ECTS or foreign equivalent; defending by Oct 31 acceptable)",
          "3–5 Page Research Proposal in Management, Strategy, or Marketing",
          "Academic CV + Reference Letters",
          "Zero university tuition fee + €1,624/year dedicated research budget",
          "No age restrictions for enrollment or MUR funding"
        ]
      }
    },
    whyStudyInItaly: {
      description: "Milan is Italy's economic powerhouse and the fashion capital of the world. Global luxury brands (Gucci, Prada, Armani), financial institutions, and multinational consultancies maintain major European headquarters in northern Italy.",
      reasons: [
        { icon: "🛍️", title: "Milan Business & Fashion Hub", desc: "Direct networking, corporate visits, and recruitment events in Europe's most vibrant commercial hub." },
        { icon: "🚢", title: "Global Supply Chain Excellence", desc: "Italy is Europe's 2nd largest manufacturing powerhouse, offering deep industrial supply chain exposure." },
        { icon: "💶", title: "Full DSU Regional Scholarship", desc: "Enjoy world-class business education at public universities with zero tuition and full financial aid." }
      ],
      scholarshipInfo: "Regional DSU tuition waiver & living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; subject to regional ISEE & call rules)."
    },
    careerScope: {
      description: "Graduates are recruited into corporate consulting, luxury marketing, supply chain planning, and international business management across European capitals.",
      roles: ["International Business Development Manager", "Global Supply Chain & Logistics Director", "Brand Strategist / Marketing Director", "Management Consultant", "Operations & Quality Assurance Lead"],
      salaryItaly: "€30,000 – €44,000 / year",
      salaryEurope: "€58,000 – €85,000 / year (Netherlands, Germany, Ireland)",
      topHiringSectors: ["Global Management Consultancies (McKinsey, BCG, Deloitte, PwC)", "Luxury & Fashion Houses (LVMH, Kering, Prada)", "FMCG Conglomerates (Unilever, Ferrero, Nestlé)", "International Logistics & Freight Forwarding"]
    },
    workRights: {
      visaType: "Italian 1-Year Job Search Residence Permit",
      duration: "12 Months Post-Study",
      stayBackNote: "Provides a full year to secure qualifying employment in Italy or across the 27 Schengen nations, with direct conversion to work residency."
    }
  },

  "economics-finance": {
    clusterId: "economics-finance",
    categoryName: "Economics, Finance, Banking & FinTech",
    icon: "📈",
    overview: {
      bachelor: {
        description: "A 3-year undergraduate foundation in microeconomic theory, macroeconomic models, calculus for economics, introductory econometrics, financial mathematics, and commercial banking systems.",
        coreFocus: ["Microeconomics & Macroeconomic Principles", "Calculus & Linear Algebra for Economics", "Probability, Statistics & Econometric Analysis", "Financial Markets & Monetary Economics", "Corporate Finance & Commercial Banking"]
      },
      master: {
        description: "Delivers rigorous training in macroeconomic and microeconomic policy, investment asset valuation, corporate finance, quantitative econometrics, algorithmic trading, FinTech blockchain systems, and monetary economics.",
        coreFocus: ["Econometric Modeling & Quantitative Analytics", "Corporate Finance & Mergers and Acquisitions (M&A)", "Investment Portfolio & Risk Management", "FinTech, Blockchain & Algorithmic Trading", "Public Economics & Central Banking Policy"]
      },
      phd: {
        description: "A 3-year doctoral research programme in advanced econometrics, macroeconomic modeling (DSGE), behavioral finance, empirical asset pricing, mechanism design, and monetary policy.",
        coreFocus: ["Microeconomic Theory & Mechanism Design", "Macroeconomic Dynamics & Monetary Policy", "Empirical Financial Econometrics & Asset Pricing", "Behavioral Economics & Experimental Methods", "International Trade & Spatial Economics"]
      }
    },
    entryRequirements: {
      bachelor: {
        eligibleStreams: ["HSC Commerce or Science with Mathematics (Bangladesh)", "GCE A-Levels with Mathematics or Economics", "12-Year High School Diploma with Strong Quantitative Grades"],
        gpaMetric: "High School GPA: Min. 3.00–3.50 / 5.00 in Bangladesh (No university CGPA)",
        entranceExam: "CISIA English TOLC-E (Logic, Reading, Mathematics) or SAT Reasoning Test",
        prerequisites: [
          "12 years of formal schooling (SSC + HSC or A-Levels in Bangladesh)",
          "University admission language proof: as set by each programme's call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka), unless the university records its language verification on Universitaly",
          "Declaration of Value (DOV) from Embassy of Italy in Dhaka or CIMEA Statement of Comparability"
        ]
      },
      master: {
        eligibleDegrees: ["BSc / BSS in Economics", "BBA / Bachelor in Finance or Accounting", "BSc in Mathematics / Statistics", "BSc in Engineering seeking Quantitative Finance transition"],
        cgpaMetric: "Bachelor's Degree CGPA: Min. 2.75 / 4.00 (Padua, Bologna, Tor Vergata: 3.00+)",
        entranceExam: "Academic Dossier Evaluation (Prerequisites: Min. 50–60 ECTS in Econ/Math/Stats)",
        prerequisites: [
          "Recognized 3-4 Year Bachelor's degree (minimum 180 ECTS foreign equivalent)",
          "Foundations in Micro/Macroeconomics, Calculus, and Statistics",
          "University admission: some programmes accept English MOI; check the call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka); MOI alone without the university's language verification on Universitaly is high-risk",
          "CIMEA Statement of Comparability or Embassy DOV"
        ]
      },
      phd: {
        eligibleMasters: ["MSc in Economics / Quantitative Economics", "MSc in Finance / Financial Engineering", "MSc in Applied Mathematics / Econometrics"],
        fundingMetric: "100% Fully Funded: €1,200–€1,650/month Tax-Free Stipend (MUR Decree 247/2022)",
        selectionProcess: "Stage 1 (Research Proposal & CV Evaluation) + Stage 2 (Online Oral Defense in English)",
        prerequisites: [
          "2-Year Master's Degree (120 ECTS or foreign equivalent; defending by Oct 31 acceptable)",
          "3–5 Page Research Proposal in Econometrics, Macro, or Finance",
          "Academic CV + GRE/Reference Letters",
          "Zero university tuition fee + €1,624/year dedicated research budget",
          "No age restrictions for enrollment or MUR funding"
        ]
      }
    },
    whyStudyInItaly: {
      description: "Italy is the historical birthplace of modern commercial banking and double-entry bookkeeping. Milan hosts Borsa Italiana (Italian Stock Exchange) and major European banking conglomerates (UniCredit, Intesa Sanpaolo).",
      reasons: [
        { icon: "🏛️", title: "Birthplace of Modern Banking", desc: "Study financial systems in the country that originated modern commercial banking." },
        { icon: "🏦", title: "Milan Financial District", desc: "Proximity to Borsa Italiana, investment asset management firms, and leading European banks." },
        { icon: "💰", title: "100% Scholarship + Campus Benefits", desc: "Complete tuition waiver and generous living allowances awarded through regional DSU programs." }
      ],
      scholarshipInfo: "Regional DSU tuition waiver & living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; subject to regional ISEE & call rules)."
    },
    careerScope: {
      description: "Graduates transition into premier roles in investment banking, risk management, central banking, and economic advisory across Europe's primary financial centers.",
      roles: ["Financial Analyst / Quantitative Strategist", "Investment Banking Associate", "Risk Management Specialist", "Economic Policy Researcher", "Auditor / Corporate Controller"],
      salaryItaly: "€32,000 – €46,000 / year",
      salaryEurope: "€65,000 – €95,000 / year (Frankfurt, London, Amsterdam, Zurich)",
      topHiringSectors: ["International Banking (Intesa Sanpaolo, BNP Paribas, UniCredit)", "Big 4 Accounting (KPMG, EY, PwC, Deloitte)", "Central Banks & International Monetary Agencies (ECB, IMF)", "Fintech Platforms & Asset Management Funds"]
    },
    workRights: {
      visaType: "Italian Graduate Stay-Back Permit",
      duration: "1 Year Schengen Extension",
      stayBackNote: "Enables graduates to pursue roles in financial hubs like Frankfurt, Amsterdam, Dublin, or Milan with full work authorization."
    }
  },

  "architecture-design": {
    clusterId: "architecture-design",
    categoryName: "Architecture, Landscape & Sustainable Urban Design",
    icon: "🏛️",
    overview: {
      bachelor: {
        description: "A 3-year undergraduate foundation in architectural drawing, descriptive geometry, history of architecture, basic building physics, structural statics, digital modeling, and introductory design studios.",
        coreFocus: ["Architectural Freehand & Technical Drawing", "Descriptive Geometry & Digital CAD/BIM", "History of Ancient & Renaissance Architecture", "Structural Statics & Construction Materials", "Introductory Urban Analysis & Studio Design"]
      },
      master: {
        description: "An intensive studio-based curriculum covering architectural design theory, sustainable urban planning, historic heritage conservation, Building Information Modeling (BIM), and ecological smart city development.",
        coreFocus: ["Architectural Design Studio & Building Theory", "Historic Heritage Preservation & Restoration", "Sustainable Urbanism & Smart Green Cities", "Landscape Architecture & Ecological Planning", "BIM (Building Information Modeling) & Digital Fabrication"]
      },
      phd: {
        description: "A 3-year doctoral research programme conducting research in heritage conservation technologies, parametric computational architecture, adaptive reuse, ecological urbanism, and digital fabrication in construction.",
        coreFocus: ["Historic Monument Conservation Technologies", "Parametric Computational Design & Algorithmic Form-Finding", "Adaptive Reuse of Industrial & Cultural Heritage", "Resilient Urban Morphologies & Smart Cities", "Robotic Digital Fabrication in Architecture"]
      }
    },
    entryRequirements: {
      bachelor: {
        eligibleStreams: ["HSC Science or Arts with Mathematics / Drawing (Bangladesh)", "GCE A-Levels with Art, Design, or Mathematics", "12-Year High School Diploma with Creative Portfolio"],
        gpaMetric: "High School GPA: Min. 3.00–3.50 / 5.00 in Bangladesh (No university CGPA)",
        entranceExam: "National Architecture Entrance Exam (Test Architettura / TIL-A) or SAT",
        prerequisites: [
          "12 years of formal schooling (SSC + HSC or A-Levels in Bangladesh)",
          "University admission language proof: as set by each programme's call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka), unless the university records its language verification on Universitaly",
          "Declaration of Value (DOV) from Embassy of Italy in Dhaka or CIMEA Statement of Comparability"
        ]
      },
      master: {
        eligibleDegrees: ["Bachelor of Architecture (BArch - 5 Years)", "BSc in Urban & Regional Planning", "BSc in Architectural Engineering", "Bachelor in Interior or Landscape Architecture"],
        cgpaMetric: "Min. 2.75 / 4.00 + High-Quality Design Portfolio (PDF is strictly required)",
        entranceExam: "Creative Portfolio Evaluation (Project drawings, sketches, render sheets, concept texts)",
        prerequisites: [
          "Recognized undergraduate degree in Architecture / Urbanism (180–240 ECTS equivalent)",
          "Creative portfolio demonstrating design studio projects and software proficiency",
          "University admission: some programmes accept English MOI; check the call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka); MOI alone without the university's language verification on Universitaly is high-risk",
          "CIMEA Statement of Comparability or Embassy DOV"
        ]
      },
      phd: {
        eligibleMasters: ["Master of Architecture (MArch / Laurea Magistrale in Architettura)", "MSc in Urban Planning / Landscape Architecture", "MSc in Architectural Restoration / Heritage"],
        fundingMetric: "100% Fully Funded: €1,200–€1,650/month Tax-Free Stipend (MUR Decree 247/2022)",
        selectionProcess: "Stage 1 (Research Proposal & Design Portfolio) + Stage 2 (Online Oral Defense in English)",
        prerequisites: [
          "2-Year Master's Degree (120 ECTS or foreign equivalent; defending by Oct 31 acceptable)",
          "3–5 Page Research Proposal in Architecture, Restoration, or Urbanism",
          "Design Portfolio + Academic CV + Reference Letters",
          "Zero university tuition fee + €1,624/year dedicated research budget",
          "No age restrictions for enrollment or MUR funding"
        ]
      }
    },
    whyStudyInItaly: {
      description: "Italy has an unmatched architectural legacy. Politecnico di Milano ranks #7 globally for architecture (QS World Rankings). Cities like Florence, Venice, and Rome serve as living, open-air architectural masterclasses.",
      reasons: [
        { icon: "🏛️", title: "World #7 Architecture School (PoliMi)", desc: "Politecnico di Milano is internationally renowned for architectural excellence and alumni influence." },
        { icon: "🎨", title: "Living Architectural Masterclass", desc: "Experience historic renaissance preservation and contemporary avant-garde designs firsthand." },
        { icon: "💶", title: "Full DSU Regional Scholarship", desc: "Complete exemption from tuition fees, subsidized student housing, and annual living stipends." }
      ],
      scholarshipInfo: "Regional DSU tuition waiver & living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; subject to regional ISEE & call rules)."
    },
    careerScope: {
      description: "Graduates are sought after by premier international architecture studios, municipal planning bodies, and heritage restoration organizations across Europe.",
      roles: ["Architect / Lead Project Designer", "Urban Planner & Smart City Strategist", "Heritage Restoration Consultant", "BIM Coordinator / Computational Designer", "Landscape Architect"],
      salaryItaly: "€28,000 – €40,000 / year",
      salaryEurope: "€52,000 – €76,000 / year (Netherlands, Germany, Switzerland)",
      topHiringSectors: ["International Architectural Studios (Renzo Piano, Foster+Partners, Zaha Hadid)", "Urban Planning Authorities & Municipalities", "Historic Heritage Conservation Organizations", "Real Estate Development & Green Construction"]
    },
    workRights: {
      visaType: "Italian Graduate Job Search Permit",
      duration: "1 Year Schengen Wide",
      stayBackNote: "Direct pathway to professional architectural registration and practice across all 27 European Union member states."
    }
  },

  "food-agriculture": {
    clusterId: "food-agriculture",
    categoryName: "Food Science, Gastronomy & Agricultural Sciences",
    icon: "🌾",
    overview: {
      bachelor: {
        description: "A 3-year undergraduate foundation in biology, plant chemistry, crop botany, agricultural ecology, microbiology, food preservation principles, and food processing technology.",
        coreFocus: ["General Biology, Plant Physiology & Botany", "Organic Chemistry & Agricultural Biochemistry", "Soil Science & Crop Production Technologies", "Microbiology & Food Quality Principles", "Economics of Agri-Food Markets"]
      },
      master: {
        description: "Examines world-renowned food quality management, gastronomic sciences, sustainable precision agriculture, viticulture and enology (wine science), food packaging innovations, and global food security economics.",
        coreFocus: ["Food Microbiology & Safety Certification (HACCP, ISO)", "Food Processing Technology & Packaging Innovation", "Precision Sustainable Agriculture & Crop Science", "Viticulture & Enology (Wine Sciences)", "Global Food Security & Agri-business Economics"]
      },
      phd: {
        description: "A 3-year doctoral research programme conducting research in sustainable crop resilience, functional bioactive foods, precision fermentation, smart digital farming, and circular agro-waste valorization.",
        coreFocus: ["Plant Stress Physiology & Climate-Resilient Crops", "Bioactive Food Compounds & Human Health", "Precision Agriculture with Remote Sensing & Drones", "Circular Agri-Waste Biorefineries", "Novel Food Fermentation & Alternative Proteins"]
      }
    },
    entryRequirements: {
      bachelor: {
        eligibleStreams: ["HSC Science with Biology & Chemistry (Bangladesh)", "GCE A-Levels with Biology or Chemistry", "12-Year High School Diploma with Agricultural / Natural Sciences"],
        gpaMetric: "High School GPA: Min. 3.00–3.50 / 5.00 in Bangladesh (No university CGPA)",
        entranceExam: "CISIA English TOLC-F or TOLC-I (Biology, Chemistry, Math) or SAT",
        prerequisites: [
          "12 years of formal schooling (SSC + HSC or A-Levels in Bangladesh)",
          "University admission language proof: as set by each programme's call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka), unless the university records its language verification on Universitaly",
          "Declaration of Value (DOV) from Embassy of Italy in Dhaka or CIMEA Statement of Comparability"
        ]
      },
      master: {
        eligibleDegrees: ["BSc in Food Engineering / Food Science & Technology", "BSc in Agriculture / Agronomy / Horticulture", "BSc in Biochemistry / Microbiology", "BSc in Nutrition & Food Sciences"],
        cgpaMetric: "Bachelor's Degree CGPA: Min. 2.65 / 4.00 (Bologna / Milan: 2.80+)",
        entranceExam: "Academic Dossier Evaluation (Prerequisites: Min. 50–60 ECTS in Agri/Food/Chem)",
        prerequisites: [
          "Recognized 3-4 Year Bachelor's degree (minimum 180 ECTS foreign equivalent)",
          "Biochemistry, Microbiology, and fundamentals of food processing",
          "University admission: some programmes accept English MOI; check the call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka); MOI alone without the university's language verification on Universitaly is high-risk",
          "CIMEA Statement of Comparability or Embassy DOV"
        ]
      },
      phd: {
        eligibleMasters: ["MSc in Food Science / Food Technology", "MSc in Agricultural Sciences / Agronomy", "MSc in Biotechnology / Food Safety"],
        fundingMetric: "100% Fully Funded: €1,200–€1,650/month Tax-Free Stipend (MUR Decree 247/2022)",
        selectionProcess: "Stage 1 (Research Proposal & CV Evaluation) + Stage 2 (Online Oral Defense in English)",
        prerequisites: [
          "2-Year Master's Degree (120 ECTS or foreign equivalent; defending by Oct 31 acceptable)",
          "3–5 Page Research Proposal in Agri-Food Innovation, Nutrition, or Agronomy",
          "Academic CV + Reference Letters",
          "Zero university tuition fee + €1,624/year dedicated research budget",
          "No age restrictions for enrollment or MUR funding"
        ]
      }
    },
    whyStudyInItaly: {
      description: "Italian food quality is celebrated globally. Italy is the world's leading wine producer and culinary trendsetter. Furthermore, the Food and Agriculture Organization of the United Nations (FAO) and WFP are headquartered in Rome.",
      reasons: [
        { icon: "🍕", title: "World Capital of Food Excellence", desc: "Italy's agri-food industry is renowned for rigorous standards, innovation, and PDO/PGI certifications." },
        { icon: "🇺🇳", title: "UN FAO Headquarters in Rome", desc: "Direct access to the Food and Agriculture Organization of the UN and World Food Programme." },
        { icon: "💶", title: "100% Scholarship Coverage", desc: "Full tuition waiver and annual cash stipends provided under regional student welfare programmes." }
      ],
      scholarshipInfo: "100% University fee waiver + €8,000+ living stipend via regional DSU authority."
    },
    careerScope: {
      description: "Graduates secure high-impact roles in multinational food corporations, agricultural technology companies, certification agencies, and international humanitarian bodies.",
      roles: ["Food Quality Assurance Manager", "R&D Food Product Developer", "Agribusiness Supply Chain Specialist", "Viticulturist / Wine Production Lead", "UN / NGO Food Security Analyst"],
      salaryItaly: "€28,000 – €42,000 / year",
      salaryEurope: "€54,000 – €78,000 / year",
      topHiringSectors: ["Global Food Giants (Ferrero, Barilla, Nestlé, Danone)", "UN Agencies (FAO, World Food Programme)", "Agrochemical & Seed Corporations (Syngenta, Bayer)", "Food Safety & Quality Certification Bodies"]
    },
    workRights: {
      visaType: "Italian Graduate Work Search Permit",
      duration: "1 Year Schengen Extension",
      stayBackNote: "Enables international graduates to take up professional roles in Europe's agricultural and food manufacturing sectors."
    }
  },

  "physics-math": {
    clusterId: "physics-math",
    categoryName: "Physics, Mathematics & Material Sciences",
    icon: "🔬",
    overview: {
      bachelor: {
        description: "A rigorous 3-year undergraduate foundation in classical mechanics, electromagnetism, optics, thermodynamics, multivariable calculus, linear algebra, differential equations, and scientific computing.",
        coreFocus: ["Classical Mechanics & Special Relativity", "Electromagnetism & Wave Optics", "Calculus, Real Analysis & Differential Equations", "Linear Algebra & Abstract Group Theory", "Laboratory Physics & Numerical Computation (Python/C++)"]
      },
      master: {
        description: "Advanced theoretical and experimental exploration of quantum mechanics, astrophysics and cosmology, applied partial differential equations, scientific high-performance computing, and condensed matter nanomaterials.",
        coreFocus: ["Quantum Computing & Quantum Information Theory", "Astrophysics, Gravitational Waves & Cosmology", "Condensed Matter & Nanomaterial Physics", "Scientific Computing & Numerical Simulations", "Applied Mathematics & Complex Systems Analysis"]
      },
      phd: {
        description: "A 3-year doctoral research programme conducting research in dark matter detection, gravitational wave astrophysics, quantum field theory, topological materials, and high-energy particle physics (CERN experiments).",
        coreFocus: ["High-Energy Particle Physics & Collider Data", "Astrophysics & Gravitational Wave Astronomy (Virgo)", "Topological Quantum Matter & Spintronics", "Quantum Field Theory & String Theory", "Supercomputing Large-Scale Cosmological Simulations"]
      }
    },
    entryRequirements: {
      bachelor: {
        eligibleStreams: ["HSC Science with Mathematics & Physics (Bangladesh)", "GCE A-Levels with Mathematics and Physics", "12-Year High School Diploma with Advanced Mathematics & Physics"],
        gpaMetric: "High School GPA: Min. 3.20–3.50 / 5.00 in Bangladesh (No university CGPA)",
        entranceExam: "CISIA English TOLC-I or TOLC-S (Mathematics, Logic, Physics) or SAT",
        prerequisites: [
          "12 years of formal schooling (SSC + HSC or A-Levels in Bangladesh)",
          "University admission language proof: as set by each programme's call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka), unless the university records its language verification on Universitaly",
          "Declaration of Value (DOV) from Embassy of Italy in Dhaka or CIMEA Statement of Comparability"
        ]
      },
      master: {
        eligibleDegrees: ["BSc in Physics", "BSc in Mathematics / Applied Mathematics", "BSc in Astronomy / Astrophysics", "BSc in Engineering Physics / Materials Science"],
        cgpaMetric: "Bachelor's Degree CGPA: Min. 2.80 / 4.00 (Padua / Sapienza: 3.10+)",
        entranceExam: "Academic Dossier Evaluation (Prerequisites: Min. 60–80 ECTS in Physics/Math)",
        prerequisites: [
          "Recognized 3-4 Year Bachelor's degree (minimum 180 ECTS foreign equivalent)",
          "Quantum Mechanics, Electrodynamics, Linear Algebra, Real Analysis",
          "University admission: some programmes accept English MOI; check the call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka); MOI alone without the university's language verification on Universitaly is high-risk",
          "CIMEA Statement of Comparability or Embassy DOV"
        ]
      },
      phd: {
        eligibleMasters: ["MSc in Physics / Theoretical Physics", "MSc in Mathematics / Applied Mathematics", "MSc in Astrophysics / Materials Science"],
        fundingMetric: "100% Fully Funded: €1,200–€1,650/month Tax-Free Stipend (MUR Decree 247/2022)",
        selectionProcess: "Stage 1 (Research Proposal & CV Evaluation) + Stage 2 (Online Oral Defense in English)",
        prerequisites: [
          "2-Year Master's Degree (120 ECTS or foreign equivalent; defending by Oct 31 acceptable)",
          "3–5 Page Research Proposal in Theoretical Physics, Quantum, or Math",
          "Academic CV + Reference Letters",
          "Zero university tuition fee + €1,624/year dedicated research budget",
          "No age restrictions for enrollment or MUR funding"
        ]
      }
    },
    whyStudyInItaly: {
      description: "As the birthplace of Galileo Galilei and Enrico Fermi, Italy remains an elite scientific superpower. Italy hosts the Gran Sasso National Laboratory (world's largest underground research center) and ICTP Trieste, in deep collaboration with CERN.",
      reasons: [
        { icon: "🌌", title: "Gran Sasso Underground Laboratory", desc: "The world's premier underground facility for dark matter and neutrino astrophysics." },
        { icon: "⚛️", title: "Direct Collaborations with CERN", desc: "INFN is a founding partner in the Large Hadron Collider experiments." },
        { icon: "💰", title: "Full DSU Regional Scholarship", desc: "Complete tuition waiver and generous living allowances awarded through regional DSU programs." }
      ],
      scholarshipInfo: "Regional DSU tuition waiver & living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; subject to regional ISEE & call rules)."
    },
    careerScope: {
      description: "Graduates are recruited by leading research institutes, quantum tech startups, quantitative financial trading desks, and optical instrumentation corporations.",
      roles: ["Research Scientist / Postdoctoral Fellow", "Quantitative Researcher / Algorithmic Modeler", "Quantum Computing Software Engineer", "Data & Simulation Engineer", "Optics & Photonics Specialist"],
      salaryItaly: "€32,000 – €46,000 / year",
      salaryEurope: "€65,000 – €92,000 / year",
      topHiringSectors: ["European Research Laboratories (INFN, CNR, CERN)", "Quantum Computing Startups", "Hedge Funds & Quantitative Trading Desks", "Semiconductor & Optical Manufacturing"]
    },
    workRights: {
      visaType: "Italian Graduate Stay-Back Permit",
      duration: "1 Year Search Period",
      stayBackNote: "Direct pathway to funded European PhD positions or high-paying industrial R&D positions across Schengen Europe."
    }
  },

  "international-relations": {
    clusterId: "international-relations",
    categoryName: "International Relations, Global Governance & Diplomacy",
    icon: "🌐",
    overview: {
      bachelor: {
        description: "A 3-year undergraduate foundation in international history, political philosophy, comparative constitutional systems, public international law, micro/macro principles, and multilateral institutions.",
        coreFocus: ["Modern & Contemporary International History", "Comparative Political Systems & Governance", "Public International Law & Treaties", "Global Political Economy & Trade", "Sociology of Globalization & Migration"]
      },
      master: {
        description: "An interdisciplinary study of global geopolitics, European Union policymaking, multilateral diplomacy, international human rights law, conflict mediation, and international development economics.",
        coreFocus: ["International Law & European Governance", "Geopolitical Strategy & Global Security Analysis", "Conflict Resolution & International Mediation", "Human Rights Advocacy & Refugee Law", "Global Economic Development & Multilateral Aid"]
      },
      phd: {
        description: "A 3-year doctoral research programme conducting research in European Union integration, Mediterranean and Middle Eastern security, international institutional law, migration dynamics, and global governance.",
        coreFocus: ["European Union Legal & Political Integration", "Mediterranean & Middle East Geopolitical Dynamics", "International Humanitarian Law & Transitional Justice", "Global Migration Governance & Border Policies", "Multilateral Environmental Agreements & Climate Diplomacy"]
      }
    },
    entryRequirements: {
      bachelor: {
        eligibleStreams: ["HSC Humanities, Science, or Commerce (Bangladesh)", "GCE A-Levels in any stream (History, Law, Politics, or English)", "12-Year High School Diploma with Social Sciences"],
        gpaMetric: "High School GPA: Min. 3.00–3.50 / 5.00 in Bangladesh (No university CGPA)",
        entranceExam: "CISIA English TOLC-E or Academic Pre-Selection Test / SAT",
        prerequisites: [
          "12 years of formal schooling (SSC + HSC or A-Levels in Bangladesh)",
          "University admission language proof: as set by each programme's call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka), unless the university records its language verification on Universitaly",
          "Declaration of Value (DOV) from Embassy of Italy in Dhaka or CIMEA Statement of Comparability"
        ]
      },
      master: {
        eligibleDegrees: ["BSS in International Relations / Political Science", "LLB / Bachelor of Laws", "BSS in Sociology / Public Administration", "BSc in Economics / Development Studies"],
        cgpaMetric: "Bachelor's Degree CGPA: Min. 2.70 / 4.00 (Bologna / Padua: 3.00+)",
        entranceExam: "Academic Dossier Evaluation (Prerequisites: Min. 50–60 ECTS in Law/Politics/History)",
        prerequisites: [
          "Recognized 3-4 Year Bachelor's degree (minimum 180 ECTS foreign equivalent)",
          "Political Science, History, Law, or International Relations background",
          "University admission: some programmes accept English MOI; check the call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka); MOI alone without the university's language verification on Universitaly is high-risk",
          "CIMEA Statement of Comparability or Embassy DOV"
        ]
      },
      phd: {
        eligibleMasters: ["MSc in International Relations / Political Science", "Master of Laws (LLM) in International Law", "MSc in European Studies / Development Studies"],
        fundingMetric: "100% Fully Funded: €1,200–€1,650/month Tax-Free Stipend (MUR Decree 247/2022)",
        selectionProcess: "Stage 1 (Research Proposal & CV Evaluation) + Stage 2 (Online Oral Defense in English)",
        prerequisites: [
          "2-Year Master's Degree (120 ECTS or foreign equivalent; defending by Oct 31 acceptable)",
          "3–5 Page Research Proposal in International Relations, Law, or Policy",
          "Academic CV + Reference Letters",
          "Zero university tuition fee + €1,624/year dedicated research budget",
          "No age restrictions for enrollment or MUR funding"
        ]
      }
    },
    whyStudyInItaly: {
      description: "Rome is an epicenter of global diplomacy. The historic Treaty of Rome laid the foundation for the European Union, and Rome hosts three major UN organizations (FAO, WFP, IFAD) alongside world-ranked diplomacy institutes in Bologna, Padua, and Rome.",
      reasons: [
        { icon: "🏛️", title: "Treaty of Rome Historic Diplomatic Hub", desc: "Study European and Mediterranean governance in the historic birthplace of European integration." },
        { icon: "🕊️", title: "Direct Access to UN Headquarters in Rome", desc: "Internship and career opportunities at the UN FAO, World Food Programme, and diplomatic missions." },
        { icon: "💶", title: "Zero Tuition via Regional Grants", desc: "Full tuition exemption and annual living stipends for qualified international candidates." }
      ],
      scholarshipInfo: "Regional DSU tuition waiver & living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; subject to regional ISEE & call rules)."
    },
    careerScope: {
      description: "Graduates build distinguished careers in diplomatic corps, the United Nations, the European Commission, and leading international think tanks.",
      roles: ["Policy Analyst / Diplomatic Attache", "UN / NGO International Programme Director", "EU Affairs & Public Policy Specialist", "Risk & Geopolitical Intelligence Consultant", "Humanitarian Aid Coordinator"],
      salaryItaly: "€28,000 – €42,000 / year",
      salaryEurope: "€55,000 – €82,000 / year (Brussels, Geneva, Vienna, The Hague)",
      topHiringSectors: ["United Nations Agencies & EU Institutions", "International Non-Governmental Organizations (Amnesty, Red Cross)", "Global Risk & Political Consultancies", "Foreign Ministries & Diplomatic Corps"]
    },
    workRights: {
      visaType: "Italian Graduate Job Search Permit",
      duration: "1 Year Schengen Wide",
      stayBackNote: "Provides a full year to secure qualifying employment in international policy centers such as Brussels, Geneva, Rome, or Vienna."
    }
  },

  "general-studies": {
    clusterId: "general-studies",
    categoryName: "Interdisciplinary & Advanced Academic Studies",
    icon: "🎓",
    overview: {
      bachelor: {
        description: "A 3-year interdisciplinary undergraduate curriculum providing a solid foundation in academic writing, critical analysis, digital methodologies, and core subject principles.",
        coreFocus: ["Academic Research Methodologies & Writing", "Critical Analytical Thinking & Data Interpretation", "European Credit Transfer System (180 ECTS)", "Digital Tools & Applied Information Systems", "Intercultural Communication & Team Projects"]
      },
      master: {
        description: "An internationally accredited English-taught degree combining rigorous academic theory with practical research projects. Taught by distinguished international faculty, preparing students for global employability or doctoral study.",
        coreFocus: ["Interdisciplinary Academic Curriculum", "Applied Research Methodologies", "European Credit Transfer System (ECTS - 120 Credits)", "International Faculty Mentorship", "Direct Path to European Employment or PhD"]
      },
      phd: {
        description: "A 3-year doctoral research programme conducting original experimental or theoretical investigations advancing human knowledge within accredited university laboratories.",
        coreFocus: ["Original Theoretical & Experimental Research", "Advanced Research Methodology & Scientific Publishing", "International Academic Collaborations & Conferences", "Doctoral Dissertation Defense", "University Teaching & Mentorship"]
      }
    },
    entryRequirements: {
      bachelor: {
        eligibleStreams: ["HSC in any academic stream (Science, Commerce, Humanities - Bangladesh)", "GCE A-Levels in relevant subjects", "12-Year International High School Diploma"],
        gpaMetric: "High School GPA: Min. 3.00–3.50 / 5.00 in Bangladesh (No university CGPA)",
        entranceExam: "University Pre-Selection Assessment or CISIA TOLC Exam",
        prerequisites: [
          "12 years of formal schooling (SSC + HSC or A-Levels in Bangladesh)",
          "University admission language proof: as set by each programme's call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka), unless the university records its language verification on Universitaly",
          "Declaration of Value (DOV) from Embassy of Italy in Dhaka or CIMEA Statement of Comparability"
        ]
      },
      master: {
        eligibleDegrees: ["Bachelor's degree in a relevant discipline with minimum 180 ECTS credits", "Diverse academic backgrounds with strong foundational coursework"],
        cgpaMetric: "Bachelor's Degree CGPA: Min. 2.60–2.80 / 4.00 (University and programme specific)",
        entranceExam: "Academic Dossier Evaluation (Prerequisites: Min. 50–60 ECTS in related field)",
        prerequisites: [
          "Recognized 3-4 Year Bachelor's degree (minimum 180 ECTS foreign equivalent)",
          "Curricular alignment with target master's syllabus",
          "University admission: some programmes accept English MOI; check the call",
          "Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka); MOI alone without the university's language verification on Universitaly is high-risk",
          "CIMEA Statement of Comparability or Embassy DOV"
        ]
      },
      phd: {
        eligibleMasters: ["Master's Degree (120 ECTS or foreign equivalent in related discipline)"],
        fundingMetric: "100% Fully Funded: €1,200–€1,650/month Tax-Free Stipend (MUR Decree 247/2022)",
        selectionProcess: "Stage 1 (Research Proposal & CV Evaluation) + Stage 2 (Online Oral Defense in English)",
        prerequisites: [
          "2-Year Master's Degree (120 ECTS or foreign equivalent; defending by Oct 31 acceptable)",
          "3–5 Page Research Proposal in target field",
          "Academic CV + Reference Letters",
          "Zero university tuition fee + €1,624/year dedicated research budget",
          "No age restrictions for enrollment or MUR funding"
        ]
      }
    },
    whyStudyInItaly: {
      description: "Italian public universities offer world-class, globally accredited degrees adhering to the Bologna Process. Students benefit from 100% tuition fee waivers and generous annual living stipends through regional DSU scholarships.",
      reasons: [
        { icon: "🌍", title: "Globally Recognized Bologna Degree", desc: "120 ECTS master's or 180 ECTS bachelor's degree recognized seamlessly across the globe." },
        { icon: "💰", title: "100% Tuition Waiver + DSU Cash", desc: "Need-based regional DSU scholarships provide tuition waivers and annual living support subject to regional ISEE & call rules." },
        { icon: "🛂", title: "1-Year European Stay-Back Visa", desc: "12-month post-study visa allowing full-time job search throughout the 27 Schengen countries." }
      ],
      scholarshipInfo: "Regional DSU tuition waiver & living support (MUR AY 2026/27 national min. €7,171.11/yr fuori sede; subject to regional ISEE & call rules)."
    },
    careerScope: {
      description: "Graduates enjoy strong international mobility, progressing into technical consulting, project management, corporate operations, or European PhD programs.",
      roles: ["Domain Specialist / Associate Consultant", "Project Manager / Technical Lead", "Junior Research Associate", "Corporate Specialist"],
      salaryItaly: "€28,000 – €40,000 / year",
      salaryEurope: "€52,000 – €75,000 / year",
      topHiringSectors: ["European Corporate Enterprises", "Multinational Consultancies", "Academic & Research Institutions", "Public Sector & Non-Profit Organizations"]
    },
    workRights: {
      visaType: "Italian Graduate Stay-Back Permit (Permesso per Ricerca Lavoro)",
      duration: "1 Year Post-Study",
      stayBackNote: "Provides 12 months to seek employment across the Schengen zone, directly convertible to long-term European residency upon signing a contract."
    }
  }
};

/**
 * Keyword routing rules to match subject titles to appropriate clusters
 */
const CLUSTER_KEYWORDS: { clusterId: string; terms: string[] }[] = [
  {
    clusterId: "ai-robotics",
    terms: ["artificial intelligence", "ai", "machine learning", "robotics", "intelligent systems", "automation", "autonomous", "control systems", "cyber-physical"]
  },
  {
    clusterId: "cybersecurity",
    terms: ["cybersecurity", "cyber security", "cyber risk", "information security", "cryptography"]
  },
  {
    clusterId: "data-science",
    terms: ["data science", "big data", "business analytics", "data analytics", "data engineering", "computational data", "social data", "data, algorithms"]
  },
  {
    clusterId: "computer-science",
    terms: ["computer science", "computer engineering", "software", "informatics", "information technology", "computing", "human-computer", "information engineering", "ict"]
  },
  {
    clusterId: "mechanical-aerospace",
    terms: ["mechanical", "aerospace", "automotive", "mechatronics", "space engineering", "vehicle", "propulsion", "aeronautical", "naval engineering", "mobility engineering"]
  },
  {
    clusterId: "electrical-electronics",
    terms: ["electrical", "electronic", "telecommunication", "communications engineering", "microelectronics", "nanotechnology", "photonics", "semiconductor", "quantum engineering"]
  },
  {
    clusterId: "civil-environmental",
    terms: ["civil", "structural", "environmental", "water", "building engineering", "hydraulic", "geotechnical", "earth dynamics", "geological", "geosciences", "geoengineering"]
  },
  {
    clusterId: "biomedical-biotech",
    terms: ["biomedical", "biotechnology", "bioinformatics", "medical engineering", "cellular", "biopharma", "bioengineering", "bionics", "molecular biology", "genetics"]
  },
  {
    clusterId: "medicine-pharmacy",
    terms: ["medicine and surgery", "imat", "pharmacy", "pharmaceutical", "nursing", "medical", "dental", "health", "clinical", "dietistic", "midwifery"]
  },
  {
    clusterId: "economics-finance",
    terms: ["economics", "finance", "banking", "fintech", "accounting", "econometrics", "economic analysis", "financial"]
  },
  {
    clusterId: "business-management",
    terms: ["business", "management", "marketing", "entrepreneurship", "strategy", "supply chain", "logistics", "administration", "commerce", "circular economy", "innovation and sustainability"]
  },
  {
    clusterId: "architecture-design",
    terms: ["architecture", "architectural", "urban", "landscape", "design", "heritage conservation", "interior design", "architettura", "spatial planning"]
  },
  {
    clusterId: "food-agriculture",
    terms: ["food", "agriculture", "agricultural", "viticulture", "agronomy", "gastronom", "enology", "crop", "agritech", "nutrizione"]
  },
  {
    clusterId: "physics-math",
    terms: ["physics", "mathematics", "mathematical", "astrophysics", "cosmology", "astronomy", "geophysics", "physical engineering"]
  },
  {
    clusterId: "international-relations",
    terms: ["international relations", "global governance", "diplomacy", "european studies", "global studies", "development", "human rights", "intercultural", "relazioni internazionali", "migrations", "global politics"]
  }
];

function termMatches(clean: string, term: string): boolean {
  // Short terms ("ai", "ict") must stand alone, or "sustainability" would read as AI.
  if (term.length <= 3) return new RegExp(`(^|[^a-z])${term}([^a-z]|$)`).test(clean);
  return clean.includes(term);
}

/**
 * Returns the study-area cluster id for a programme title ("general-studies" when no rule matches).
 */
export function matchSubjectClusterId(subjectName: string): string {
  if (!subjectName) return "general-studies";
  const clean = subjectName.toLowerCase();
  // The most specific (longest) matching term wins, so "bioinformatics" beats "informatics".
  let best = { id: "general-studies", length: 0 };
  for (const rule of CLUSTER_KEYWORDS) {
    if (!CLUSTERS[rule.clusterId]) continue;
    for (const term of rule.terms) {
      if (term.length > best.length && termMatches(clean, term)) best = { id: rule.clusterId, length: term.length };
    }
  }
  return best.id;
}

/**
 * Returns comprehensive, verified Subject Intelligence for any given course name and academic level
 */
export function getSubjectIntelligence(subjectName: string, level?: string): SubjectDetailInfo {
  const normLevel: "Bachelor" | "Master" | "PhD" =
    level?.toLowerCase().startsWith("bach")
      ? "Bachelor"
      : level?.toLowerCase().startsWith("phd")
      ? "PhD"
      : "Master";

  const cluster = CLUSTERS[matchSubjectClusterId(subjectName)] ?? CLUSTERS["general-studies"]!;

  // Construct Level-Specific Intelligence Output
  if (normLevel === "Bachelor") {
    const bReq = cluster.entryRequirements.bachelor;
    const bOverview = cluster.overview.bachelor;
    return {
      clusterId: cluster.clusterId,
      categoryName: cluster.categoryName,
      badge: "Undergraduate Degree • 3 Years (180 ECTS)",
      icon: cluster.icon,
      level: "Bachelor",
      overview: {
        description: bOverview.description,
        degreeType: "Laurea Triennale (Italian First Cycle Academic Degree - EQF Level 6)",
        credits: "180 ECTS European University Credits",
        duration: "3 Academic Years (6 Semesters)",
        coreFocus: bOverview.coreFocus,
        officialFramework: "Italian Ministry (MUR) National Degree Class & CUN Regulations"
      },
      targetAudience: {
        description: "Designed for secondary school graduates with 12 completed years of formal schooling (SSC + HSC or A-Levels in Bangladesh) entering university-level higher education.",
        eligibleDegrees: bReq.eligibleStreams,
        recommendedCgpa: bReq.gpaMetric,
        prerequisites: bReq.prerequisites,
        entranceExam: bReq.entranceExam,
        languageRequirement: "Admission: as the programme's call sets · Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka), unless the university records language verification on Universitaly",
        schoolingRequirement: "Strict 12 Years of Formal Schooling (SSC + HSC or A-Levels)"
      },
      whyStudyInItaly: cluster.whyStudyInItaly,
      careerScope: cluster.careerScope,
      workRights: cluster.workRights
    };
  }

  if (normLevel === "PhD") {
    const pReq = cluster.entryRequirements.phd;
    const pOverview = cluster.overview.phd;
    return {
      clusterId: cluster.clusterId,
      categoryName: cluster.categoryName,
      badge: "Research Doctorate • 3 Years (100% Funded)",
      icon: cluster.icon,
      level: "PhD",
      overview: {
        description: pOverview.description,
        degreeType: "Dottorato di Ricerca (Third Cycle Research Doctorate - EQF Level 8)",
        credits: "3 Years Research & Doctoral Defense",
        duration: "3 Academic Years (6 Semesters)",
        coreFocus: pOverview.coreFocus,
        officialFramework: "MUR Ministerial Decree 247/2022 & National Doctoral Regulations"
      },
      targetAudience: {
        description: "Designed for postgraduates holding a 2-year Master's degree (120 ECTS or foreign equivalent) committed to advancing high-impact academic or industrial research.",
        eligibleDegrees: pReq.eligibleMasters,
        recommendedCgpa: pReq.fundingMetric,
        prerequisites: pReq.prerequisites,
        entranceExam: pReq.selectionProcess,
        languageRequirement: "Admission: IELTS or English MOI, as the PhD call sets (the visa language rule is checked separately)",
        schoolingRequirement: "2-Year Master's Degree (120 ECTS or Foreign Equivalent)"
      },
      whyStudyInItaly: cluster.whyStudyInItaly,
      careerScope: cluster.careerScope,
      workRights: cluster.workRights
    };
  }

  // Master's (Default)
  const mReq = cluster.entryRequirements.master;
  const mOverview = cluster.overview.master;
  return {
    clusterId: cluster.clusterId,
    categoryName: cluster.categoryName,
    badge: "Postgraduate Degree • 2 Years (120 ECTS)",
    icon: cluster.icon,
    level: "Master",
    overview: {
      description: mOverview.description,
      degreeType: "Laurea Magistrale (Italian Second Cycle Bologna Degree - EQF Level 7)",
      credits: "120 ECTS European University Credits",
      duration: "2 Academic Years (4 Semesters)",
      coreFocus: mOverview.coreFocus,
      officialFramework: "Italian Ministry (MUR) National Degree Class (Laurea Magistrale)"
    },
    targetAudience: {
      description: "Designed for university graduates holding a recognized 3-4 year Bachelor's degree (minimum 180 ECTS) in relevant technical, quantitative, or domain disciplines.",
      eligibleDegrees: mReq.eligibleDegrees,
      recommendedCgpa: mReq.cgpaMetric,
      prerequisites: mReq.prerequisites,
      entranceExam: mReq.entranceExam,
      languageRequirement: "Admission: some programmes accept English MOI · Visa: IELTS 6.0, not older than two years (Embassy of Italy in Dhaka), unless the university records language verification on Universitaly",
      schoolingRequirement: "Recognized 3-4 Year Bachelor's Degree (Min. 180 ECTS Foreign Equivalent)"
    },
    whyStudyInItaly: cluster.whyStudyInItaly,
    careerScope: cluster.careerScope,
    workRights: cluster.workRights
  };
}