/* Flow 3 data: drafts directory, wizard templates/sections, program component master list, AI picks. */
GW.data.drafts = [
  { id: 'd0', name: 'Care With Intention — Global HIV-Hepatitis QI', meta: 'Infectious Disease · HIV · 47 sections', template: 'Infectious Disease – Global QI Base', date: 'Today, 9:15 AM', by: 'L. Sanchez', status: 'Drafting', progress: '18 of 47 sections edited', editor: true },
  { id: 'd1', name: 'Earlier Recognition of Relapsing MS — 2027', meta: 'Neurology · Multiple Sclerosis · 22 sections', template: 'General – Educational Learning Pathway', date: 'Today, 10:42 AM', by: 'L. Sanchez', status: 'Generating', progress: 'Drafting section 9 of 22' },
  { id: 'd2', name: 'MRD-Guided AML Pathway — 2027 Cycle', meta: 'Oncology · AML · 22 sections', template: 'Oncology – Educational Learning Pathway', date: 'Oct 21, 2026', by: 'L. Sanchez', status: 'Drafting', progress: '14 of 22 sections edited' },
  { id: 'd3', name: 'HIV PrEP Capacity Expansion', meta: 'Infectious Disease · HIV · 16 sections', template: 'Infectious Disease – Capacity Building', date: 'Oct 19, 2026', by: '[Writer]', status: 'Exported', progress: 'Exported Oct 19, 2026' },
  { id: 'd4', name: 'Heart Failure GDMT QI Renewal', meta: 'Cardiology · Heart Failure · 15 sections', template: 'Cardiology – Quality Improvement', date: 'Oct 16, 2026', by: '[Writer]', status: 'Drafting', progress: '6 of 15 sections edited' },
  { id: 'd5', name: 'NSCLC Biomarker Testing Pathway', meta: 'Oncology · NSCLC · 24 sections', template: 'Oncology – Educational Learning Pathway', date: 'Oct 12, 2026', by: 'L. Sanchez', status: 'Exported', progress: 'Exported Oct 10, 2026', editedSince: true },
  { id: 'd6', name: 'RSV Prevention in Older Adults', meta: 'Infectious Disease · RSV · 20 sections', template: 'General – Educational Learning Pathway', date: 'Sep 26, 2026', by: 'L. Sanchez', status: 'Exported', progress: 'Exported Sep 29, 2026' }
];

GW.data.wizardTemplates = [
  { id: 't1', name: 'Oncology – Quality Improvement Base', ta: 'Oncology', format: 'Quality Improvement' },
  { id: 't4', name: 'Oncology – Educational Learning Pathway', ta: 'Oncology', format: 'Educational Learning Pathway' },
  { id: 't3', name: 'Infectious Disease – Capacity Building', ta: 'Infectious Disease', format: 'Capacity Building' },
  { id: 't7', name: 'Infectious Disease – Global QI Base', ta: 'Infectious Disease', format: 'Quality Improvement' },
  { id: 't5', name: 'Cardiology – Quality Improvement', ta: 'Cardiology', format: 'Quality Improvement' },
  { id: 't2', name: 'General – Educational Learning Pathway', ta: 'General', format: 'Educational Learning Pathway' },
  { id: 't6', name: 'General – Live Symposium', ta: 'General', format: 'Live Symposium' }
];

/** Template sections as the wizard sees them (title, rule, required, optional link to a component/partner). */
GW.data.wizardSections = function (templateId) {
  const S = (title, rule, required, link) => ({ title, rule, required: required !== false, link: link || '' });
  const ELP = [
    S('Executive Summary', 'ai'), S('Needs Assessment', 'ai'), S('Gap Analysis', 'ai'), S('Learning Objectives', 'ai'),
    S('Target Audience', 'ai'), S('Learning Pathway Overview', 'ai'), S('Educational Design & Format', 'ai'), S('Program Components', 'component'),
    S('Clinical Case Challenges', 'ai', false, 'cases'), S('Patient Perspective Integration', 'ai', false), S('Faculty & Planning Committee', 'blank'),
    S('Recruitment & Promotion Plan', 'ai'), S('Partner Roles', 'ai', false, 'partners'), S('Outcomes Measurement Plan', 'latest'),
    S('Evaluation Methodology', 'latest'), S('Data Analysis & Reporting', 'ai'), S('Timeline & Milestones', 'blank'), S('Accreditation', 'latest'),
    S('Organizational Overview & Awards', 'latest', false), S('Data Privacy & Security', 'latest'), S('Faculty Disclosure Policy', 'latest'),
    S('Sustainability & Dissemination', 'ai', false), S('References', 'ai'), S('Budget Narrative', 'blank')
  ];
  const QI = [
    S('Executive Summary', 'ai'), S('Program Components', 'component'), S('Needs Assessment', 'ai'), S('Gap Analysis', 'ai'), S('Learning Objectives', 'ai'), S('Target Audience', 'ai'),
    S('Educational Design', 'ai'), S('Quality Improvement Methodology', 'latest'), S('Outcomes Measurement Plan', 'latest'),
    S('Faculty & Planning Committee', 'blank'), S('Timeline & Milestones', 'blank', false), S('Accreditation', 'latest'), S('Organizational Overview & Awards', 'latest', false)
  ];
  if (templateId === 't4') return ELP;
  if (templateId === 't2') return ELP.filter((s) => s.title !== 'Patient Perspective Integration' && s.title !== 'Partner Roles');
  return QI;
};

GW.data.componentCategories = [
  { id: 'live', name: 'Live & Interactive Educational Events' },
  { id: 'digital', name: 'On-Demand & Micro-Learning Digital Media' },
  { id: 'poc', name: 'Point-of-Care Clinical Guides & Patient Resources' },
  { id: 'data', name: 'Data, Research, & Analytics' }
];
(function () {
  const PRE = 'Pre/post knowledge assessment';
  const C = (id, cat, label, desc, rules) => ({ id, cat, label, desc, rules });
  /** Official program component master list. `rules` (evaluation rules) are placeholders to confirm with Outcomes. */
  GW.data.components = [
    C('webinar', 'live', 'Multi-Accredited Live National Webinar', 'Expert-led live virtual broadcast with case discussions, live polling and interactive Q&A on evidence-based practice.', [PRE, 'Program evaluation survey']),
    C('symposium', 'live', 'Live Symposium / ConnectED Platform', 'Multi-faceted live (often livestreamed) event with patient video vignettes, clinical encounter labs, case-based scenarios and audience engagement tools.', [PRE, 'Commitment-to-change survey']),
    C('auditfb', 'live', 'Audit-Feedback Sessions', 'Expert-led sessions that review site-specific baseline data, highlight best practices and guide clinic-level action plans.', ['Action-plan tracking', 'Follow-up practice survey']),
    C('qiexchange', 'live', 'Quality Improvement (QI) Exchange Sessions', 'Peer-to-peer forums where clinics review benchmark reports, discuss implementation progress, problem-solve barriers and refine action plans.', ['Benchmark report review', 'Follow-up practice survey']),
    C('ppcollab', 'live', 'Patient-Provider Collaborative Learning Sessions', 'Locally hosted, expert-facilitated sessions to improve communication, patient empowerment and shared decision-making.', ['Patient & provider surveys']),
    C('summits', 'live', 'Treatment Optimization / Collaborative Summits', 'Regional live sessions using small-group, micro case-based activities to share clinical pearls and apply the latest guidelines.', ['Commitment-to-change survey', 'Follow-up survey']),
    C('officehours', 'live', 'Emerging Evidence Deep Dive Office Hours', 'Open, conversational virtual forum held post-webinar to explore nuanced clinical questions and complex cases.', ['Question-theme analysis']),
    C('webcast', 'digital', 'Multi-Accredited On-Demand Webcast', 'Post-produced recording of a live webinar or symposium with on-demand polling and downloadable slides, typically available for 12 months.', [PRE, 'Follow-up survey']),
    C('podcast', 'digital', 'On-Demand Video Podcast Series', 'Micro-learning video and audio podcasts on specific clinical aspects or extending live-event content.', ['Engagement analytics', 'Post-test']),
    C('cases', 'digital', 'Interactive Clinical Case Challenges', 'Guided patient treatment journeys with history, lab data, interactive questions, immediate expert feedback and rationales.', ['Case-based performance assessment']),
    C('biodigital', 'digital', 'BioDigital Animation', 'Interactive 3D medical animation of disease pathophysiology, signaling pathways and affected organs, with expert voiceover.', ['Engagement analytics']),
    C('theratalk', 'digital', 'TheraTalk On-Demand Video', 'Expert-led video discussion with 3D animation and patient testimonials on novel therapies and unmet needs.', [PRE]),
    C('micdrop', 'digital', 'Clinical Mic Drop', 'Concise faculty interview on the design, outcomes and clinical implications of pivotal trials.', ['Engagement analytics']),
    C('booster', 'digital', 'Booster Quiz', 'Short, focused interactive quiz that reinforces critical evidence and new trial data.', ['Knowledge retention score']),
    C('playbooks', 'poc', 'Clinical Playbooks & Protocol Templates', 'Customizable, region-specific guides with protocol templates for treatment initiation, monitoring, staffing and care management.', ['Adoption survey']),
    C('pocres', 'poc', 'Point-of-Care Provider Resources', 'Quick-reference materials for practice: flip books, workflow guides, clinical trials pocket guides, communication guides.', ['Utility survey']),
    C('faq', 'poc', 'Downloadable FAQ Resource', 'Compiled answers to common real-world clinical questions gathered during program registration.', ['Download analytics']),
    C('patientkit', 'poc', 'Patient Education Toolkits & Trackers', 'Patient-facing resources for shared decision-making, symptom and adverse-event tracking, and practical disease-management tips.', ['Patient-reported outcomes survey']),
    C('qinav', 'poc', 'Online QI Navigator', 'Digital hub with best-practice tutorials, mock clinical consultations, enduring presentations and guides for running QI locally.', ['Utilization analytics', PRE]),
    C('aihub', 'poc', 'AI-Curated Content Hub', 'Platform that curates the latest insights from peer-reviewed publications and clinical conferences using machine learning and user analytics.', ['Engagement analytics']),
    C('baseline', 'data', 'Clinic Enrollment and Baseline Data Collection', 'Recruit clinics, identify champions and run baseline surveys mapping practice patterns, provider confidence and workflow barriers.', ['Baseline practice survey']),
    C('rwdata', 'data', 'Real-World Performance Data Assessment', 'Claims-based outcomes analysis comparing pre- and post-intervention treatment patterns against matched controls.', ['Claims-based pre/post vs. matched control']),
    C('abstract', 'data', 'Abstract Submission', 'Submit program outcomes, survey data or performance metrics to leading peer-reviewed medical conferences.', ['Outcomes publication'])
  ];
})();
/** What the AI returns for the sample wizard (component id -> reason). */
GW.data.aiComponentPicks = {
  symposium: 'Core concept: “foundational knowledge” delivered at a live event',
  webcast: 'Pairs with the live symposium in most past Educational Learning Pathway grants',
  cases: 'Core concept: “case-based application”',
  baseline: 'Core concept: “baseline … chart audits” at participating practices',
  auditfb: 'Core concept: “practice-level change” measured with follow-up audits'
};
GW.data.conferenceLookup = function (url) {
  if (!/^https?:\/\/[^\s.]+\.[^\s]+/i.test(url)) return { error: 'invalid' };
  if (/hematology\.org/i.test(url)) return { conference: '68th ASH Annual Meeting', start: '2026-12-12', end: '2026-12-15' };
  return { error: 'notfound' };
};
GW.data.sampleConcept = '<p>Frontline treatment decisions in acute myeloid leukemia increasingly depend on measurable residual disease (MRD) results, yet many community hematologist-oncologists report limited confidence in ordering, interpreting and acting on MRD testing.</p><p>This educational learning pathway will help clinicians integrate MRD assessment into frontline and post-remission decisions. It moves learners from foundational knowledge to case-based application, then to practice-level change through baseline and follow-up chart audits.</p><ul><li>Primary audience: community hematologist-oncologists and advanced practice providers</li><li>Core gap: translating MRD results into treatment and transplant referral decisions</li><li>Intended outcome: more consistent MRD-informed decision-making across participating practices</li></ul>';
