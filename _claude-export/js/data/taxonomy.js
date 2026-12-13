/* Controlled taxonomies. API: GET /api/grant-writer/taxonomies (therapeutic_areas, disease_states, grant_program_formats, supporters). */
window.GW.data = window.GW.data || {};
GW.data.taxonomy = {
  therapeuticAreas: ['Oncology', 'Infectious Disease', 'Cardiology', 'Neurology', 'Immunology', 'Endocrinology'],
  diseaseStates: {
    'Oncology': ['AML', 'Myelodysplastic Syndromes (MDS)', 'CLL', 'Multiple Myeloma', 'NSCLC', 'Breast Cancer', 'Prostate Cancer'],
    'Infectious Disease': ['HIV', 'Hepatitis C', 'Hepatitis B', 'RSV', 'COVID-19'],
    'Cardiology': ['Heart Failure', 'Atrial Fibrillation', 'Hyperlipidemia'],
    'Neurology': ['Multiple Sclerosis', 'Migraine', 'Alzheimer’s Disease'],
    'Immunology': ['Psoriasis', 'Rheumatoid Arthritis', 'Atopic Dermatitis'],
    'Endocrinology': ['Type 2 Diabetes', 'Obesity', 'Thyroid Eye Disease']
  },
  programFormats: ['Quality Improvement', 'Educational Learning Pathway', 'Capacity Building', 'Live Symposium', 'Enduring Online Activity', 'Audit-Feedback', 'Webcast Series'],
  supporters: ['Supporter A', 'Supporter B', 'Supporter C', 'Supporter D', 'Supporter E', 'Supporter F', 'Supporter G', 'Supporter H'],
  partners: ['MedPage Today', 'PatientPoint', 'ISID', 'IDSA', 'AGA', '[Medical society A]', '[Medical society B]', '[Patient advocacy group]', '[Academic center]'],
  /** Extra terms the TA-agnostic guardrail strips from program formats. */
  extraBannedTerms: ['Hematologic Oncology', 'Hematology', 'MDS', 'HBV', 'HCV'],
  /** Taxonomy values the AI added recently (shown as "Recently added" in the Template Builder). */
  recentlyAdded: ['RSV', 'Thyroid Eye Disease', 'Enduring Online Activity']
};
GW.data.taxonomy.allDiseases = Object.keys(GW.data.taxonomy.diseaseStates).reduce((a, k) => a.concat(GW.data.taxonomy.diseaseStates[k]), []);

/**
 * TA-agnostic guardrail for program formats (mirrors the backend validation rule).
 * "Oncology Clinical Case Challenge Series" -> { value: "Clinical Case Challenge Series", removed: ["Oncology"] }
 */
GW.data.cleanFormat = function (raw) {
  const t = GW.data.taxonomy;
  const banned = t.therapeuticAreas.concat(t.allDiseases, t.extraBannedTerms).sort((a, b) => b.length - a.length);
  let s = (raw || '').trim();
  const removed = [];
  banned.forEach((b) => {
    const re = new RegExp('(^|\\s|-)' + b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s|-|$)', 'i');
    if (re.test(s)) { removed.push(b); s = s.replace(re, ' '); }
  });
  s = s.replace(/\s+/g, ' ').replace(/^[-\s]+|[-\s]+$/g, '').trim();
  return { value: s, removed: removed };
};
