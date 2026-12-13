/* Flow 3 data: the generated sample draft shown in the Web Assemble editor. */
(function () {
  const A = (title, sources, paras, x) => Object.assign({ title, type: 'ai', sources, paras, level: 1 }, x || {});
  const B = (title, tag, x) => Object.assign({ title, type: 'latest', tag, paras: ['[Current text of the ' + tag + ' boilerplate block is inserted here.]'], level: 1 }, x || {});
  const N = (title, placeholder, x) => Object.assign({ title, type: 'blank', paras: [], placeholder, level: 1 }, x || {});
  const G = (title) => ({ title, type: 'group', paras: [], level: 1 });
  const a2 = (title, x) => A(title, 4, ['[AI-drafted text for “' + title + '” appears here, grounded in the core concept and matching library grants.]'], x);
  const H2 = { level: 2 }; const H3 = { level: 3 };

  GW.data.editorDraft = {
    id: 'd0',
    title: 'Care With Intention — Global HIV-Hepatitis QI',
    template: 'Infectious Disease – Global QI Base',
    templateId: 't7',
    scope: 'Infectious Disease · HIV & viral hepatitis coinfection',
    exportName: 'Care_With_Intention_HIV-Hepatitis_QI_Draft1.docx',
    sourceTags: 'Infectious Disease · HIV · Hepatitis B/C',
    /** H1 titles that start a new page on export. */
    pageBreakBefore: ['Executive Summary', 'Why PRIME?', 'Needs Assessment', 'Educational Design and Methods', 'Project Design and Methods', 'Implementation Plan', 'Evaluation Plan'],
    sections: [
      G('Cover Page'),
      { title: 'Proposal Header', type: 'ai', sources: 3, cover: 'header', level: 2, paras: [] },
      { title: 'Partners Grid', type: 'latest', tag: 'Prime_Partner_Logos', cover: 'partners', level: 2, paras: [], items: ['AbsoluteCare', 'Health Access Free & Charitable Clinic', 'King’s College London', 'University of Bonn', 'MedPage Today', 'IDSA', 'AGA', 'ISID'] },
      B('Corporate Awards', 'Prime_Corporate_Awards', { level: 2, cover: 'awards', awards: [
        { years: '2025, 2023, 2022, 2017', name: 'ACEhp Alliance Industry Summit Best in Class Outcomes Poster Recognition' },
        { years: '2024, 2021, 2019', name: 'ACEhp William Campbell Felch Award for Research in CE' },
        { years: '2024', name: 'ACEhp Award for Outstanding Outcomes in CE Assessment' },
        { years: '2023, 2018', name: 'ACEhp Alliance Industry Summit Best in Class Outcomes Award' },
        { years: '2023', name: 'ACEhp Award for Outstanding Educational Collaboration' },
        { years: '2018', name: 'ACEhp Award for Outstanding CE Outcomes Assessment' },
        { years: '2017', name: 'ACEhp Award for Outstanding Innovation in Continuing Professional Development (CPD)' }
      ] }),
      B('TA Conference Presentations', 'Prime_TA_Conferences_Logos', { level: 2, cover: 'conf', items: ['IDWeek', 'ACTHIV', 'AIDS 2026', 'AASLD · The Liver Meeting'], variant: ' · Infectious Disease variant' }),
      B('Point of Contact & Footer', 'Prime_Contact_Footer', { level: 2, cover: 'footer' }),
      A('Executive Summary', 6, [
        'The clinical management of people living with HIV (PLWH) has been revolutionized by modern antiretroviral therapy (ART), yet viral hepatitis coinfection remains a primary driver of liver-related morbidity and mortality. Because HIV and viral hepatitis share transmission routes, coinfection is a pressing global challenge, and the synergy between these viruses accelerates disease progression.',
        'Despite significant progress in HIV treatment, gaps in clinical decision-making and persistent stigma continue to place people living with HIV, particularly those with viral hepatitis coinfection, at increased risk. A critical safety gap has emerged as clinicians transition patients to newer two-drug regimens, many of which are HBV-inactive.',
        'PRIME proposes an innovative quality improvement initiative to assess gaps in care utilizing real-world data, equipping clinical teams with resources to develop effective action plans, including tools to support culturally competent care for patients with HIV and viral hepatitis coinfection, while measuring tangible improvements.'
      ], { key: 'exec', after: ['Always the Right Audience: Using a well-established, highly successful program-location-and-recruitment methodology, PRIME will identify and recruit ID clinics in the US and Europe with high volumes of patients who have coinfection with HIV and viral hepatitis.'] }),
      { title: 'Program Components', type: 'component', level: 2, paras: [] },
      B('Why PRIME?', 'Prime_Why_PRIME', { locked: true }),
      B('PRIME’s Expertise in HIV and Viral Hepatitis', 'Prime_Expertise_InfectiousDisease', { level: 2, locked: true, paras: ['PRIME has extensive experience in designing, developing, implementing, and evaluating CE programs on HIV and viral hepatitis. In addition, we have presented the methods and findings of our research and education programs at major medical conferences, including recent posters at IDWeek, IAS, and The Liver Meeting.'] }),
      B('Select PRIME References and Publications', 'Prime_Publications_Select', H2),
      A('Needs Assessment', 5, ['[Summary of key gaps and educational needs for HIV and viral hepatitis coinfection. The evidence for each gap follows in the subsections below.]']),
      A('The Significant Burden of Viral Hepatitis Coinfection Among People Living With HIV', 6, ['Because HIV and viral hepatitis share transmission routes, coinfection is common, and it accelerates liver disease progression. Addressing hepatitis targets is no longer a standalone goal but a prerequisite for successful long-term HIV care. [Verify epidemiologic figures against cited sources.]'], { level: 2, key: 'burden' }),
      A('Evolving Therapies and Provider Challenges in the Era of Modern ART', 5, ['As clinicians transition patients to newer two-drug regimens, including long-acting injectables, many of which are HBV-inactive, screening for HBV before switching is inconsistent, creating a risk of HBV reactivation and serious liver injury. [Add citation.]'], H2),
      A('Overlapping Stigma in People Living With HIV and Viral Hepatitis', 4, ['For co-infected patients, particularly people who inject drugs, overlapping stigma creates a fear of double disclosure that reduces willingness to engage with health systems. Non-stigmatizing, patient-centered care is essential to keeping patients in care and reaching Sustained Virologic Response (SVR). [Add citation.]'], H2),
      B('Recent PRIME Data in HIV and Viral Hepatitis', 'Prime_Data_HIV_ViralHepatitis', H2),
      N('References', 'List the references cited in the Needs Assessment.', H2),
      A('Educational Design and Methods', 4, ['The initiative pairs real-world baseline data with live audit-feedback, peer collaboration and enduring online resources so that each clinic can set, implement and measure its own action plan.']),
      a2('Learning Objectives', H2),
      A('Target Audience and Accreditations', 3, ['Primary target audience: Infectious diseases specialists and their teams who treat, care for, and/or support people living with HIV and viral hepatitis coinfection. Secondary target audience: Hepatologists, primary care providers, and their teams who treat, care for, and/or support people living with HIV and viral hepatitis coinfection.'], H2),
      A('Project Design and Methods', 6, ['The QI initiative follows five stages: clinic enrollment and baseline data collection; live audit-feedback sessions featuring the Culturally Aware Communication Guide; the multi-accredited Online QI Navigator; Coinfection Collaborative Summits; and abstract submission.']),
      a2('Recruitment and Enrollment of HIV Clinics', H2),
      a2('Baseline Assessment: HCP Surveys', H2),
      a2('Four (4) 1.0-hour Live Audit-Feedback Sessions', H2),
      a2('Multi-Accredited Online QI Navigator', H2),
      a2('Culturally Aware Communication Guide', H3),
      a2('Two (2) Mock Clinical Consultation Videos', H3),
      a2('Two (2) 1.0-hour Live Coinfection Collaborative Summits', H2),
      a2('Abstract Submission', H2),
      B('Implementation Plan', 'Prime_Implementation_Plan'),
      B('Faculty Selection Criteria', 'Prime_Faculty_Selection', H2),
      a2('Dissemination Strategies', H2),
      B('PRIME Network', 'Prime_Network_Reach', H3),
      B('MedPage Today', 'Prime_Partner_MedPageToday', H3),
      B('Evaluation Plan', 'Prime_Evaluation_Plan'),
      B('Outcomes Administration, Collection, and Analysis', 'Prime_Outcomes_Methodology', H2),
      B('Outcomes Communication Plan', 'Prime_Outcomes_Communication', H2),
      N('References', 'Compile the references cited across the proposal.', H2)
    ].map((x, k) => Object.assign(x, { key: x.key || 'k' + k })),

    /** Custom blocks inserted in sections, keyed by section key. */
    blocks: {
      exec: [{ id: 'c1', type: 'callout', text: 'This Innovative Quality Improvement Initiative will equip teams from HIV clinics in the United States and Europe with evidence-based strategies, practical tools, and culturally-competent approaches to optimize care for people co-infected with HIV and viral hepatitis through: 1) Baseline assessments of practice patterns and barriers and facilitators to optimal care; 2) Focused audit-feedback sessions to review baseline survey data and develop action plans to close identified gaps; 3) Coinfection Collaborative Summits to discuss lessons learned; 4) Follow-up surveys to assess the impact of interventions; 5) Multi-accredited on-demand video; 6) Online QI Navigator; and 7) Abstract publication for further scalability and sustainability of the initiative.', rev: 0 }],
      burden: [{ id: 'q1', type: 'quote', text: '“Death from HCV is not emphasized enough…”', attr: '– Dr. Brianna Norton, Einstein College of Medicine', img: '', rev: 0 }]
    },

    /** Program Components table: one row per component, generated from the Executive Summary + wizard Step 3. Row count is fixed. */
    componentRows: [
      { id: 'baseline', type: 'Clinic Enrollment & Baseline Data', src: 'Exec Summary item 1', title: 'Clinic Enrollment and Baseline Data Collection', dates: 'March – June 2026', learners: '', bullets: [
        { t: '4 HIV clinics (2 in US, 2 in Europe) supporting high volumes of patients living with HIV and viral hepatitis coinfection' },
        { t: 'Baseline assessment will evaluate current practice patterns as well as barriers and facilitators to optimal care for patients with HIV and hepatitis coinfection' }] },
      { id: 'auditfb', type: 'Audit-Feedback Sessions', src: 'Exec Summary item 2', title: 'Four (4) 1.0-hour Live Audit-Feedback Sessions', dates: 'May 27, 2026 – August 31, 2026', learners: '40', bullets: [
        { t: 'Led by 1 global HIV expert and 1 internal HCP per clinic' },
        { t: '2 sessions focused on HBV coinfection and 2 sessions focused on HCV coinfection' },
        { t: 'Guided review of survey data and evidence-based practices to support team-based identification of gaps and development of action plans' },
        { t: 'Each audit-feedback session will feature:', subs: [
          { h: 'Downloadable Culturally Aware Communication Guide', t: 'to support clinicians in addressing stigma, identifying barriers to care, and creating individualized care plans' },
          { h: 'Mock Clinical Consultation', t: 'with a provider and patient demonstrating the Guide in practice, endured in the Online QI Navigator as a standalone, nonaccredited activity' }] }] },
      { id: 'summits', type: 'Collaborative Summits', src: 'Exec Summary item 3', title: 'Two (2) 1.0-hour Live Coinfection Collaborative Summits', dates: 'September 15 – October 30, 2026', learners: '40', bullets: [
        { t: 'Participating clinic teams share lessons learned, successes, and remaining barriers from their action plans' },
        { t: 'Moderated by the global HIV expert faculty' }] },
      { id: 'followup', type: 'Real-World Data & Analytics', src: 'Exec Summary item 4', title: 'Follow-up Surveys and Impact Assessment', dates: 'November – December 2026', learners: '', bullets: [
        { t: 'Repeat of baseline surveys with participating clinic teams' },
        { t: 'Measures changes in practice patterns, confidence, and identified barriers against baseline' }] },
      { id: 'webcast', type: 'Multi-Accredited On-Demand Webcast', src: 'Exec Summary item 5', title: '1.0-hour Multi-Accredited On-Demand Video', dates: 'October 28, 2026 – October 27, 2027', learners: '2,500', bullets: [
        { t: 'Faculty discussion of key findings and best practices from the audit-feedback sessions and summits' },
        { t: 'Hosted on PRIME’s platform and promoted through partner channels' }] },
      { id: 'qinav', type: 'Online QI Navigator', src: 'Exec Summary item 6', title: 'Multi-Accredited Online QI Navigator', dates: 'May 27, 2026 – October 27, 2027', learners: '1,500', bullets: [
        { t: 'Central hub housing the Communication Guide, Mock Clinical Consultation, and QI tools' },
        { t: 'Self-directed QI pathway for clinicians beyond the participating clinics' }] },
      { id: 'abstract', type: 'Abstract & Poster Development', src: 'Exec Summary item 7', title: 'Abstract Submission to a Leading Society Meeting', dates: '2027', learners: '', bullets: [
        { t: 'Outcomes of the initiative submitted as an abstract to a leading HIV or hepatology meeting' }] }
    ],
    audiencePrimary: 'Infectious disease specialists and their teams who treat, care for, and/or support people living with HIV and viral hepatitis coinfection',
    audienceSecondary: 'Hepatologists, primary care providers, and their teams who treat, care for, and/or support people living with HIV and viral hepatitis coinfection',
    budget: '$260,000'
  };

  /** Image Library: graphics from past grants with AI metadata used for semantic search. */
  GW.data.images = [
    { id: 'i1', kind: 'timeline', file: 'QI_Timeline_4Phase.png', desc: 'Timeline graphic for clinical trials', section: 'Implementation Plan', alt: 'A 4-phase clinical trial timeline.', tags: 'timeline schedule phases milestones dates gantt roadmap' },
    { id: 'i2', kind: 'bar', file: 'Outcomes_PrePost_Bar.png', desc: 'Bar chart comparing pre- and post-activity knowledge scores', section: 'Evaluation Plan', alt: 'Bar chart of learner knowledge scores before and after education.', tags: 'chart graph results outcomes improvement data' },
    { id: 'i3', kind: 'map', file: 'Global_Sites_Map.png', desc: 'World map marking participating clinic sites in the US and Europe', section: 'Project Design and Methods', alt: 'World map with clinic locations in the United States and Europe.', tags: 'map world global sites locations geography international' },
    { id: 'i4', kind: 'cycle', file: 'AuditFeedback_Cycle.png', desc: 'Circular audit-feedback quality improvement cycle', section: 'Project Design and Methods', alt: 'Four-step cycle: audit, feedback, action plan and reassessment.', tags: 'cycle process diagram qi quality improvement pdsa loop' },
    { id: 'i5', kind: 'donut', file: 'Learner_Profession_Mix.png', desc: 'Donut chart of learners by profession', section: 'Target Audience and Accreditations', alt: 'Donut chart showing the share of learners by profession.', tags: 'chart pie audience learners professions breakdown' },
    { id: 'i6', kind: 'screen', file: 'QI_Navigator_Screenshot.png', desc: 'Screenshot of the Online QI Navigator home screen', section: 'Project Design and Methods', alt: 'Online QI Navigator home screen with module tiles.', tags: 'screenshot platform website portal online navigator ui' },
    { id: 'i7', kind: 'panel', file: 'Faculty_Panel_Photo.jpg', desc: 'Photo of a faculty panel discussion at a live meeting', section: 'Educational Design and Methods', alt: 'Three faculty members seated at a conference panel table.', tags: 'photo people faculty experts summit live event' },
    { id: 'i8', kind: 'logos', file: 'Partner_Logos_Row.png', desc: 'Grid of partner organization logos', section: 'Cover Page & Partners', alt: 'Partner organization logos.', tags: 'logos partners brands cover organizations' }
  ];
})();
