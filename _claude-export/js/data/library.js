/* Flow 1 data: Grant Library rows, the sample upload's AI scan result, and its detected sections. */
GW.data.grants = [
  { id: 'gr1', title: 'Closing Gaps in Frontline AML Treatment Selection', file: 'AML_Frontline_QI_FINAL.docx', ta: 'Oncology', disease: 'AML', supporters: ['Supporter A', 'Supporter B'], formats: ['Quality Improvement'], status: 'Approved', date: 'Sep 30, 2026' },
  { id: 'gr2', title: 'Advancing HIV PrEP Uptake in Community Clinics', file: 'HIV_PrEP_CapacityBuilding.docx', ta: 'Infectious Disease', disease: 'HIV', supporters: ['Supporter C'], formats: ['Capacity Building', 'Live Symposium'], status: 'Approved', date: 'Sep 12, 2026' },
  { id: 'gr3', title: 'Hepatitis C Elimination: From Screening to Cure', file: 'HCV_Elimination_ELP.docx', ta: 'Infectious Disease', disease: 'Hepatitis C', supporters: ['Supporter D'], formats: ['Educational Learning Pathway'], status: 'Rejected', date: 'Aug 28, 2026' },
  { id: 'gr4', title: 'Optimizing Sequencing in Relapsed Multiple Myeloma', file: 'RRMM_Sequencing_ELP.docx', ta: 'Oncology', disease: 'Multiple Myeloma', supporters: ['Supporter A'], formats: ['Educational Learning Pathway', 'Webcast Series'], status: 'Approved', date: 'Aug 14, 2026' },
  { id: 'gr5', title: 'GDMT Optimization for Heart Failure in Primary Care', file: 'HF_GDMT_QI.docx', ta: 'Cardiology', disease: 'Heart Failure', supporters: ['Supporter E', 'Supporter F'], formats: ['Quality Improvement', 'Audit-Feedback'], status: 'Approved', date: 'Jul 22, 2026' },
  { id: 'gr6', title: 'Earlier Recognition of Relapsing Multiple Sclerosis', file: 'RMS_Recognition_ELP.docx', ta: 'Neurology', disease: 'Multiple Sclerosis', supporters: ['Supporter G'], formats: ['Educational Learning Pathway'], status: 'Rejected', date: 'Jul 03, 2026' },
  { id: 'gr7', title: 'Biomarker Testing in Advanced NSCLC', file: 'NSCLC_Biomarker_CB.docx', ta: 'Oncology', disease: 'NSCLC', supporters: ['Supporter B', 'Supporter H', 'Supporter C'], formats: ['Capacity Building'], status: 'Approved', date: 'Jun 18, 2026' },
  { id: 'gr8', title: 'RSV Prevention in Older Adults', file: 'RSV_OlderAdults_QI.docx', ta: 'Infectious Disease', disease: 'RSV', supporters: ['Supporter D'], formats: ['Quality Improvement'], status: 'Approved', date: 'Jun 02, 2026' }
];

/** What Stage 1 (upload + LLM metadata scan) returns for the sample file. `from` = AI explanation shown in the ⓘ tooltip. */
GW.data.sampleUpload = {
  fileName: 'HR-MDS_CaseChallenge_ELP_FINAL.docx',
  fileSize: '2.3 MB',
  scan: {
    title: 'Advancing Risk-Adapted Care in Higher-Risk Myelodysplastic Syndromes',
    ta: { value: 'Oncology', isNew: false, from: 'Auto-matched: the document says “Hematologic Oncology.”' },
    disease: { value: 'Higher-Risk MDS', isNew: true, from: 'Not in the Oncology list yet. Found as “higher-risk myelodysplastic syndromes.”', similar: 'Myelodysplastic Syndromes (MDS)' },
    formats: [
      { value: 'Educational Learning Pathway', isNew: false, from: 'Auto-cleaned: found as “Oncology Educational Learning Pathway”. “Oncology” removed.' },
      { value: 'Clinical Case Challenge Series', isNew: true, from: 'Auto-cleaned: found as “Oncology Clinical Case Challenge Series”. “Oncology” removed.' }
    ],
    supporters: [
      { value: 'Supporter A', isNew: false, from: 'Auto-matched: the document says “Supporter A Pharmaceuticals, Inc.”' },
      { value: 'Supporter J', isNew: true, from: '' }
    ],
    status: 'Approved'
  },
  scanSteps: [
    ['Reading the title page and executive summary', 'found the title'],
    ['Matching therapeutic area', 'Oncology (existing)'],
    ['Matching disease state in Oncology', '1 new value'],
    ['Matching program formats, without TA or disease terms', '1 existing, 1 new'],
    ['Matching supporters', '1 existing, 1 new']
  ],
  ingestStages: ['Splitting by heading hierarchy', 'Classifying sections into groupings', 'Matching sections to the library', 'Indexing chunks with inherited tags']
};

/** Section types, grouped by canonical grouping label. Picking a type sets its grouping behind the scenes. */
GW.data.sectionTypeCategories = [
  { name: 'Cover / Title', items: ['Cover Page'] },
  { name: 'Executive Summary', items: ['Executive Summary'] },
  { name: 'About PRIME', items: ['Why PRIME?', 'PRIME’s Therapeutic Expertise'] },
  { name: 'Needs Assessment / Educational Gap', items: ['Needs Assessment', 'Gap Analysis', 'Barriers to Optimal Care'] },
  { name: 'Program Design & Educational Format', items: ['Learning Objectives', 'Educational Design and Methods', 'Project Design and Methods'] },
  { name: 'Target Audience & Recruitment', items: ['Target Audience', 'Recruitment and Enrollment of Sites'] },
  { name: 'Outcomes & Evaluation Plan', items: ['Evaluation Plan', 'Outcomes Measurement Plan'] },
  { name: 'Accreditation & Compliance', items: ['CME Accreditation Statement'] },
  { name: 'Faculty & Partners', items: ['Faculty & Planning Committee', 'Partner Organization Roles'] },
  { name: 'Budget / Commercial Support', items: ['Budget Narrative'] },
  { name: 'Other', items: ['References'] }
];
GW.data.groupOfSectionType = (t) => {
  const c = GW.data.sectionTypeCategories.filter((g) => g.items.indexOf(t) !== -1)[0];
  return c ? c.name : 'Other';
};

/** Stage 2 output for the sample grant: heading hierarchy + AI-suggested section type. `help` set = needs review. */
(function () {
  const PARTIAL = 'Partial match. Confirm it or choose a closer section type.';
  const NOMATCH = 'No close match. Choose a section type or add it as a new one.';
  const S = (id, level, heading, excerpt, type, help) => ({ id, level, heading, excerpt, type, needsReview: !!help, help: help || '' });
  GW.data.sampleSections = [
    S('s1', 1, 'Proposal Cover', 'Advancing Risk-Adapted Care in Higher-Risk Myelodysplastic Syndromes · Submitted by PRIME Education, LLC · Requested amount…', 'Cover Page'),
    S('s2', 1, 'Executive Overview', 'Patients with higher-risk MDS face rapid progression to AML, yet risk stratification with IPSS-M remains inconsistent in community practice…', 'Executive Summary'),
    S('s3', 1, 'About PRIME Education', 'PRIME Education has delivered more than 1,000 accredited activities and is recognized for outcomes-driven, evidence-based education…', 'Why PRIME?'),
    S('s4', 1, 'Statement of Need', 'Recent surveys indicate that fewer than half of community hematologists routinely apply molecular risk models when selecting therapy…', 'Needs Assessment'),
    S('s5', 2, 'Practice Gaps in Higher-Risk MDS Risk Stratification', 'Gap 1: Inconsistent use of IPSS-M. Gap 2: Delays in referral for transplant evaluation. Gap 3: Limited use of shared decision-making…', 'Gap Analysis'),
    S('s6', 2, 'Barriers to Timely HMA Initiation', 'Clinicians report uncertainty about when to start hypomethylating agents and how long to continue therapy before assessing response…', 'Barriers to Optimal Care', PARTIAL),
    S('s7', 1, 'Learning Objectives', 'Upon completion, participants should be able to: apply IPSS-M to classify patients; select appropriate frontline therapy…', 'Learning Objectives'),
    S('s8', 1, 'Educational Approach', 'This Educational Learning Pathway combines on-demand modules with a series of interactive clinical case challenges…', 'Educational Design and Methods'),
    S('s9', 2, 'Clinical Case Challenge Series', 'Four case challenges will present patients at different risk levels; learners choose management steps and receive expert feedback…', 'Educational Design and Methods', NOMATCH),
    S('s10', 1, 'Intended Audience', 'Hematologist-oncologists, advanced practice providers, and pharmacists caring for patients with MDS in community and academic settings…', 'Target Audience'),
    S('s11', 1, 'Measuring Impact', 'Outcomes will be measured at Moore’s Levels 1–5 using pre/post-tests, case-based assessments, and 60-day follow-up surveys…', 'Outcomes Measurement Plan'),
    S('s12', 1, 'Disclosure and Commercial Support Policy', 'In accordance with the ACCME Standards for Integrity and Independence, all faculty disclosures will be collected and mitigated…', 'CME Accreditation Statement', PARTIAL),
    S('s13', 1, 'Faculty', 'Course Director: [Name], MD, Professor of Medicine, Division of Hematology. Faculty will be selected based on expertise in MDS…', 'Faculty & Planning Committee'),
    S('s14', 1, 'Budget Justification', 'The requested budget of $185,000 covers content development, faculty honoraria, platform hosting, and outcomes analysis…', 'Budget Narrative'),
    S('s15', 1, 'References', '1. Bernard E, et al. Molecular International Prognostic Scoring System for MDS. NEJM Evid. 2022…', 'References')
  ];
})();
