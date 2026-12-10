import type { SeedScheme } from './seedData.ts';

export const EXTRA_STATE_SCHEMES_PART1: SeedScheme[] = [
  // 1. ANDHRA PRADESH (2 new)
  {
    slug: 'andhra-pradesh-apmip-micro-irrigation',
    name: 'Andhra Pradesh Micro Irrigation Project (APMIP)',
    shortName: 'APMIP Irrigation',
    governmentLevel: 'State',
    stateName: 'Andhra Pradesh',
    category: 'Irrigation',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Statewide micro-irrigation initiative by the Department of Horticulture, Government of Andhra Pradesh, assisting farmers in installing drip and sprinkler systems to conserve groundwater across Rayalaseema and coastal belts.',
    objectives: [
      'Maximize crop yield per unit of water through pressurized drip and sprinkler irrigation.',
      'Provide tiered capital subsidies favoring small, marginal, and SC/ST cultivators.',
      'Enable automatic fertigation and reduce weed growth and agricultural labour expenses.',
    ],
    benefits:
      'Micro-irrigation subsidy of 90% for Small & Marginal farmers across all districts (100% for SC/ST small & marginal farmers up to unit ceilings) and 50%–70% for medium/other farmers up to 5 hectares as per APMIP norms.',
    eligibilitySummary:
      'Resident farmers of Andhra Pradesh owning agricultural land up to 5 hectares with a reliable borewell, open well, or farm pond water source.',
    eligibilityRules: {
      states: ['Andhra Pradesh'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
      minLandAcres: 0.25,
      maxLandAcres: 12.35,
      department: 'Department of Horticulture (APMIP), Government of Andhra Pradesh',
      status: 'Active',
      referenceUrl: 'https://pmksy.gov.in/',
      applicationPortalAvailable: false,
      notes: [
        'Farmers must not have availed APMIP micro-irrigation subsidy on the same survey number within the past 7–10 years.',
        'Dedicated APMIP online portal (apmip.ap.gov.in) is currently unavailable; applications are submitted through local Rythu Seva Kendras (RSKs) / Village Horticulture Assistants.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & AP Pattadar Passbook / 1-B Adangal',
      'Caste Certificate (for 100% SC/ST small/marginal farmer slab)',
      'Water Source & Borewell Discharge Declaration',
      'Bank Account Passbook & Farmer Photograph',
    ],
    applicationProcedure: [
      'Official Application Portal Currently Unavailable online; visit your nearest Village Secretariat / Rythu Seva Kendra (RSK) for APMIP micro-irrigation registration.',
      'Submit biometric Aadhaar authentication along with Pattadar Passbook and preferred empaneled drip company.',
      'After technical field survey and administrative sanction, deposit farmer share; dealer installs system for geo-tagged verification.',
    ],
    officialUrl: 'https://www.myscheme.gov.in/schemes/pmksypdmc',
    logoUrl: '/src/assets/images/schemes/andhra-pradesh-apmip-micro-irrigation.png',
    lastVerifiedDate: '2026-12-10',
    isPopular: false,
  },
  {
    slug: 'andhra-pradesh-sunna-vaddi-crop-loan',
    name: 'Andhra Pradesh Sunna Vaddi Panta Rinalu (Zero Interest Crop Loans)',
    shortName: 'AP Sunna Vaddi',
    governmentLevel: 'State',
    stateName: 'Andhra Pradesh',
    category: 'Agricultural Credit',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
    overview:
      'State interest-subvention programme by the Department of Agriculture, Government of Andhra Pradesh, reimbursing the farmer’s crop-loan interest burden on institutional loans up to ₹1,00,000 repaid on schedule.',
    objectives: [
      'Provide effectively interest-free short-term institutional crop credit to farmers and CCRC tenant cultivators.',
      'Encourage timely repayment of Kharif and Rabi crop loans taken from banks and cooperative societies.',
      'Reduce reliance on high-interest private money lenders during cultivation seasons.',
    ],
    benefits:
      '100% interest reimbursement (4% state interest subvention paired with Central prompt repayment subvention) on crop loans up to ₹1,00,000 repaid within one year of disbursement, credited directly to borrower accounts.',
    eligibilitySummary:
      'Farmers and licensed CCRC tenant farmers in Andhra Pradesh who avail short-term crop loans up to ₹1,00,000 from public, RRB, or cooperative banks and repay principal with interest within the due date.',
    eligibilityRules: {
      states: ['Andhra Pradesh'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
      department: 'Department of Agriculture, Government of Andhra Pradesh',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/',
      notes: [
        'Borrower must register crop cultivation in e-Crop / e-Panta booking at the village level.',
        'Timely loan repayment within 365 days is mandatory to receive interest reimbursement.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Crop Loan Account Number',
      'Land Record (1-B / Pattadar Passbook) or CCRC Card',
      'Bank Repayment Receipt & e-Panta / e-Crop Entry',
      'Aadhaar-seeded Bank Passbook',
    ],
    applicationProcedure: [
      'Avail a crop loan up to ₹1 lakh from a scheduled commercial, RRB, or Cooperative Bank with Aadhaar linkage.',
      'Ensure your seasonal sown crop is recorded in e-Crop at the Village Secretariat (RBK).',
      'Repay the loan within one year; eligible interest subvention is verified on apagrisnet.gov.in and credited directly.',
    ],
    officialUrl: 'https://apagrisnet.gov.in/',
    logoUrl: '/src/assets/images/schemes/andhra-pradesh-sunna-vaddi-crop-loan.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 2. ARUNACHAL PRADESH (2 new)
  {
    slug: 'arunachal-pradesh-atma-nirbhar-bagwani',
    name: 'Arunachal Pradesh Atma Nirbhar Bagwani Yojana (ANBY)',
    shortName: 'Atma Nirbhar Bagwani',
    governmentLevel: 'State',
    stateName: 'Arunachal Pradesh',
    category: 'Horticulture & Inputs',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
    overview:
      'State horticulture flagship scheme by the Department of Horticulture, Government of Arunachal Pradesh, empowering hill farmers and SHGs to establish commercial kiwi, orange, apple, large cardamom, walnut, and arecanut orchards through credit-linked capital subsidies.',
    objectives: [
      'Expand high-value temperate and sub-tropical fruit orchards suited to Arunachal Pradesh’s agro-climatic zones.',
      'Blend institutional bank credit with upfront 45% State Government subsidy to minimize farmer debt burden.',
      'Promote area expansion, fencing, and orchard establishment with assured nursery planting materials.',
    ],
    benefits:
      '45% front-ended State Government capital subsidy paired with 45% scheduled bank term loan and 10% farmer/group margin contribution for approved horticulture plantation & orchard units.',
    eligibilitySummary:
      'Indigenous/bonafide farmers, Farmer Producer Groups, and Self-Help Groups residing in Arunachal Pradesh holding verified agricultural/horticulture land and bank KYC.',
    eligibilityRules: {
      states: ['Arunachal Pradesh'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
      minLandAcres: 0.25,
      department: 'Department of Horticulture, Government of Arunachal Pradesh',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/schemes/anbyap',
      notes: [
        'Covers kiwi, mandarin orange, apple, walnut, persimmon, pineapple, and large cardamom clusters.',
        'Selection is scrutinized by the District Level Monitoring Committee (DLMC) chaired by the Deputy Commissioner.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & APST / Permanent Resident Certificate',
      'Land Possession Certificate (LPC) / Gram Sabha Certification',
      'Orchard Project Proposal & Cost Estimate',
      'Bank Account Details & Bank Loan Consent',
    ],
    applicationProcedure: [
      'Visit the District Horticulture Office (DHO) or review circulars on agri.arunachal.gov.in.',
      'Submit your ANBY orchard application form with LPC and planting crop plan.',
      'Upon DLMC approval and bank loan sanction, the 45% State subsidy is released to support planting and inputs.',
    ],
    officialUrl: 'https://agri.arunachal.gov.in/',
    logoUrl: '/src/assets/images/schemes/arunachal-pradesh-atma-nirbhar-bagwani.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'arunachal-pradesh-atma-nirbhar-pashu-palan',
    name: 'Arunachal Pradesh Atma Nirbhar Pashu Palan Yojana (ANPPY)',
    shortName: 'Atma Nirbhar Pashu Palan',
    governmentLevel: 'State',
    stateName: 'Arunachal Pradesh',
    category: 'Dairy, Livestock & Fisheries',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
    overview:
      'State animal husbandry livelihood scheme by the Department of Animal Husbandry, Veterinary & Dairy Development, Government of Arunachal Pradesh, offering 45% credit-linked capital subsidies for commercial dairy, piggery, goatry, and poultry units.',
    objectives: [
      'Increase local production of milk, meat, and eggs to make Arunachal Pradesh livestock self-reliant.',
      'Generate sustainable self-employment for unemployed rural youth, women SHGs, and progressive farmers.',
      'Upgrade scientific animal housing, veterinary care, and Mithun/dairy breeding stock.',
    ],
    benefits:
      '45% State Government subsidy combined with 45% institutional bank credit and 10% beneficiary contribution on approved piggery, dairy cow, goat farming, backyard poultry, and Mithun rearing projects.',
    eligibilitySummary:
      'Permanent resident farmers, progressive livestock keepers, unemployed youth, and SHGs in Arunachal Pradesh with suitable shed space and valid bank accounts.',
    eligibilityRules: {
      states: ['Arunachal Pradesh'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
      department: 'Dept. of Animal Husbandry, Veterinary & Dairy Development, Arunachal Pradesh',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/schemes/anppy',
      notes: [
        'Covers dairy units (2–4 cows), 10+1/20+2 piggery units, 20+2 goatery units, and poultry units.',
        'Veterinary certification of livestock purchase and shed inspection is mandatory before subsidy settlement.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & APST / PRC Certificate',
      'Land Ownership / Lease Proof for Livestock Shed',
      'Project Report & Quotation from District Veterinary Officer',
      'Bank Passbook & No-Dues Declaration',
    ],
    applicationProcedure: [
      'Check application schedules on arunachalpradesh.gov.in or at your District Veterinary Office.',
      'Submit the ANPPY livestock unit application with shed availability proof and bank branch choice.',
      'Post DLMC selection and bank sanction, establish the livestock unit to receive the 45% capital subsidy.',
    ],
    officialUrl: 'https://arunachalpradesh.gov.in/',
    logoUrl: '/src/assets/images/schemes/arunachal-pradesh-atma-nirbhar-pashu-palan.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 3. ASSAM (2 new)
  {
    slug: 'assam-cm-samagra-gramya-unnayan',
    name: 'Assam Chief Minister Samagra Gramya Unnayan Yojana (CMSGUY – Farm Mechanization)',
    shortName: 'Assam CMSGUY',
    governmentLevel: 'State',
    stateName: 'Assam',
    category: 'Farm Mechanization',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
    overview:
      'Signature rural transformation programme by the Government of Assam equipping village farmers and Farm Management Committees (FMCs) with subsidized tractors, power tillers, paddy reapers, and irrigation assets to double rural farm productivity.',
    objectives: [
      'Provide every revenue village Farmer Group / FMC with high-capacity farm tractors and implements at heavily subsidized cost.',
      'Accelerate double and triple cropping across Brahmaputra and Barak valleys through timely mechanization.',
      'Lower custom hiring costs for marginal smallholders across rural Assam.',
    ],
    benefits:
      '70% State Government subsidy (up to ₹5.50 lakh per tractor unit) paired with 20% institutional bank loan and 10% beneficiary group contribution for approved tractors and matching agricultural implements.',
    eligibilitySummary:
      'Registered farmers’ groups (8–10 adult active cultivator members per group from the same revenue village) in Assam holding valid agricultural land.',
    eligibilityRules: {
      states: ['Assam'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
      department: 'Department of Agriculture / CMSGUY Society, Government of Assam',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/',
      notes: [
        'Group members must be bonafide cultivating residents of the revenue village with combined landholdings.',
        'At least one group member must hold a valid tractor driving licence for group tractor operation.',
      ],
    },
    requiredDocuments: [
      'Aadhaar & Voter IDs of all Farmer Group Members',
      'Land Patta / Revenue Records of Group Members',
      'Group Bank Account Details & Joint Resolution',
      'Driving Licence of Designated Operator & Quotations',
    ],
    applicationProcedure: [
      'Visit diragri.assam.gov.in or contact your District Agriculture Officer (DAO) for village group enrollment windows.',
      'Form an eligible 8–10 farmer group, submit land records and joint bank account details at the Block/District office.',
      'Post screening committee approval and 10% group margin deposit, procure tractor from empaneled suppliers.',
    ],
    officialUrl: 'https://diragri.assam.gov.in/',
    logoUrl: '/src/assets/images/schemes/assam-cm-samagra-gramya-unnayan.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'assam-mukhyamantri-atmanirbhar-asom',
    name: 'Mukhyamantri Atmanirbhar Asom Abhijan (CMAAA – Agri & Allied)',
    shortName: 'CMAAA Assam Agri',
    governmentLevel: 'State',
    stateName: 'Assam',
    category: 'Dairy, Livestock & Fisheries',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Landless / Tenant'],
    overview:
      'Entrepreneurship and rural agri-allied enterprise programme by the Government of Assam empowering youth and rural graduates to launch profitable dairy, fisheries, poultry, piggery, sericulture, and agro-processing micro-enterprises.',
    objectives: [
      'Support youth-led commercial ventures in fisheries, dairy farming, poultry hatcheries, and plantation horticulture.',
      'Provide interest-free financial support combining 50% government subsidy with 50% interest-free term loan.',
      'Build self-employment capacity across every legislative assembly constituency of Assam.',
    ],
    benefits:
      'Financial assistance of ₹2 lakh for eligible general rural youth/farmers (50% government grant + 50% interest-free loan repayable after 5 years) and up to ₹5 lakh for eligible technical/professional agri-graduates.',
    eligibilitySummary:
      'Permanent resident youth of Assam aged 28–45 (Employment Exchange registered, holding skills/experience in agriculture, fisheries, veterinary, or allied sectors, not a loan defaulter).',
    eligibilityRules: {
      states: ['Assam'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
      department: 'Industries, Commerce & Public Enterprise Dept. with Agri/Fisheries Assam',
      status: 'Active',
      referenceUrl: 'https://fisheries.assam.gov.in/',
      notes: [
        'Only one member per family can avail assistance under CMAAA.',
        'Eligible sectors prominently include Agriculture & Horticulture, Fisheries, Dairy, Poultry, Goatry, and Piggery.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & PAN Card',
      'Assam Employment Exchange Registration Card',
      'Educational Qualification & Bank Account Passbook',
      'Agri / Allied Enterprise Project Proposal',
    ],
    applicationProcedure: [
      'Register online at cmaaa.assam.gov.in during open enrollment notifications using Aadhaar and mobile verification.',
      'Select Agriculture, Fisheries, or Animal Husbandry trade and upload your project plan.',
      'Complete district screening interview and management training before phased DBT grant release.',
    ],
    officialUrl: 'https://cmaaa.assam.gov.in/',
    logoUrl: '/src/assets/images/schemes/assam-mukhyamantri-atmanirbhar-asom.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 4. BIHAR (2 new)
  {
    slug: 'bihar-rajya-fasal-sahayata-yojana',
    name: 'Bihar Rajya Fasal Sahayata Yojana (BRFSY)',
    shortName: 'Bihar Fasal Sahayata',
    governmentLevel: 'State',
    stateName: 'Bihar',
    category: 'Crop Insurance',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
    overview:
      'Zero-premium state crop loss compensation scheme operated by the Cooperative Department, Government of Bihar, protecting both landowner (Raiyat) and tenant (Non-Raiyat) farmers against weather-induced crop yield shortfalls.',
    objectives: [
      'Provide free crop risk protection without charging any insurance premium from farmers.',
      'Extend equal financial protection to tenant cultivators and sharecroppers across Bihar.',
      'Assess Gram Panchayat-level yield losses transparently through Crop Cutting Experiments (CCEs).',
    ],
    benefits:
      'Financial grant of ₹7,500 per hectare if yield loss is up to 20%, and ₹10,000 per hectare if yield loss exceeds 20%, subject to a maximum eligible ceiling of 2 hectares per farmer per season (zero farmer premium).',
    eligibilitySummary:
      'Registered resident farmers of Bihar (both Raiyat landholders and Non-Raiyat tenant cultivators) holding a 13-digit Bihar Agriculture DBT ID and cultivating notified Kharif/Rabi crops.',
    eligibilityRules: {
      states: ['Bihar'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
      maxLandAcres: 4.94,
      department: 'Department of Co-operation (Sahkarita Vibhag), Government of Bihar',
      status: 'Active',
      referenceUrl: 'https://dbtagriculture.bihar.gov.in/',
      notes: [
        'Covers notified Kharif crops (paddy, maize, soybean, potato) and Rabi crops (wheat, gram, arhar, mustard, onion, etc.).',
        'Non-Raiyat farmers must upload Ward Sadasya / Farmer Advisor attested sowing declaration.',
      ],
    },
    requiredDocuments: [
      '13-digit Bihar DBT Farmer Registration ID & Aadhaar Card',
      'Land Possession Certificate / Current Land Revenue Receipt (for Raiyat)',
      'Signed Self-Declaration Form verified by Ward Member / Kisan Salahkar (for Non-Raiyat)',
      'Aadhaar-linked Bank Account Details',
    ],
    applicationProcedure: [
      'Generate your 13-digit Farmer Registration ID at dbtagriculture.bihar.gov.in if not registered yet.',
      'Visit esahkari.bihar.gov.in during Kharif/Rabi application windows and enter your Registration Number.',
      'Select crop area, upload land/declaration proofs, and await Panchayat CCE loss notification for DBT settlement.',
    ],
    officialUrl: 'https://esahkari.bihar.gov.in/',
    logoUrl: '/src/assets/images/schemes/bihar-rajya-fasal-sahayata-yojana.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'bihar-har-khet-tak-sinchai',
    name: 'Bihar Saat Nishchay-2: Har Khet Tak Sinchai Ka Pani',
    shortName: 'Har Khet Sinchai BR',
    governmentLevel: 'State',
    stateName: 'Bihar',
    category: 'Irrigation',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Flagship irrigation expansion mission under Saat Nishchay Part-2 by the Government of Bihar integrating Water Resources, Minor Water Resources, and Agriculture Departments to connect every cultivable plot to assured irrigation via tube wells, check dams, canals, and individual farm wells.',
    objectives: [
      'Eliminate un-irrigated farming pockets by providing tube wells, solar pumps, check dams, and Ahars/Pynes.',
      'Subsidize on-farm irrigation infrastructure including private tube wells and water storage tanks under Mukhyamantri Niji Nalkoop Yojana.',
      'Preserve groundwater and stabilize Kharif & Rabi yields across rainfed districts.',
    ],
    benefits:
      '50% to 80% capital subsidy (50% General, 70% EBC/OBC, 80% SC/ST) for shallow/medium private tube well boring & pump sets under Mukhyamantri Niji Nalkoop Yojana, plus free community check-dam and canal restoration.',
    eligibilitySummary:
      'Resident farmers of Bihar owning at least 0.40 acres (16 katha / 40 decimal) of agricultural land where public irrigation access is lacking.',
    eligibilityRules: {
      states: ['Bihar'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
      minLandAcres: 0.4,
      department: 'Department of Minor Water Resources & Agriculture, Government of Bihar',
      status: 'Active',
      referenceUrl: 'https://state.bihar.gov.in/wrd/',
      notes: [
        'Minimum 40 decimals (0.40 acre) agricultural land holding is typically required for individual tube well subsidies.',
        'Community check-dams and Ahar-Pyne restoration works are executed free by departmental divisions.',
      ],
    },
    requiredDocuments: [
      'Bihar DBT Farmer Registration ID & Aadhaar Card',
      'Land Possession Certificate (LPC) / Updated Bhumi Rasid (min. 40 decimal)',
      'Caste Certificate (for SC/ST/EBC higher subsidy tier)',
      'Aadhaar-linked Bank Passbook & Site Geo-Photo',
    ],
    applicationProcedure: [
      'Log in to mwrd.bihar.gov.in or dbtagriculture.bihar.gov.in using your Bihar Farmer Registration Number.',
      'Apply under Mukhyamantri Niji Nalkoop Yojana or view village-level Har Khet Tak Sinchai works.',
      'Post site inspection and boring/motor installation, upload bills and geo-tagged photos for DBT subsidy release.',
    ],
    officialUrl: 'https://dbtagriculture.bihar.gov.in/',
    logoUrl: '/src/assets/images/schemes/bihar-har-khet-tak-sinchai.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 5. CHHATTISGARH (2 new)
  {
    slug: 'chhattisgarh-saur-sujala-yojana',
    name: 'Chhattisgarh Saur Sujala Yojana',
    shortName: 'Saur Sujala CG',
    governmentLevel: 'State',
    stateName: 'Chhattisgarh',
    category: 'Solar & Irrigation',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Solar irrigation pump subsidy programme implemented by Chhattisgarh State Renewable Energy Development Agency (CREDA) providing heavily subsidized 3 HP and 5 HP solar agricultural pumps to off-grid farmers across tribal and rural areas.',
    objectives: [
      'Deliver reliable daytime solar irrigation in villages lacking conventional grid power lines.',
      'Replace costly diesel pumps with zero-fuel solar pumping infrastructure.',
      'Ensure up to 90%–95% effective capital subsidy to small, SC/ST, and general category farmers.',
    ],
    benefits:
      'Heavily subsidized 3 HP (DC/AC) and 5 HP solar agricultural water pumps—beneficiary contribution ranges roughly ₹7,000 to ₹24,800 (depending on pump HP and ST/SC/OBC/General category) against market costs of ₹3.5–₹4.5 lakh.',
    eligibilitySummary:
      'Resident farmers of Chhattisgarh owning agricultural land with an existing dug well, borewell, or perennial water body in areas prioritized for solar electrification.',
    eligibilityRules: {
      states: ['Chhattisgarh'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
      minLandAcres: 0.25,
      department: 'CREDA & Department of Agriculture, Government of Chhattisgarh',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/schemes/ssy-cg',
      notes: [
        'Priority is accorded to un-electrified hamlets and smallholders possessing a functional water source.',
        'CREDA oversees 5-year free maintenance warranty on installed solar pump units.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Caste Certificate (if ST/SC/OBC)',
      'B-1 Khasra Land Record & Rin Pustika',
      'Water Source Proof & No-Electric Pump Undertaking',
      'Bank Passbook & Demand Draft / Beneficiary Share Receipt',
    ],
    applicationProcedure: [
      'Visit creda.co.in or apply through your Rural Agricultural Extension Officer (RAEO) / District CREDA Office.',
      'Submit land records, water source details, and caste certificate for feasibility verification.',
      'Deposit the fixed subsidized beneficiary share once sanctioned; CREDA empaneled teams install the pump.',
    ],
    officialUrl: 'https://creda.co.in/',
    logoUrl: '/src/assets/images/schemes/chhattisgarh-saur-sujala-yojana.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'chhattisgarh-bhumiheen-krishi-majdoor',
    name: 'Chhattisgarh Deendayal Upadhyay Bhumiheen Krishi Majdoor Kalyan Yojana',
    shortName: 'Bhumiheen Krishi CG',
    governmentLevel: 'State',
    stateName: 'Chhattisgarh',
    category: 'Income Support',
    targetCategories: ['Landless / Tenant'],
    overview:
      'Dedicated rural welfare grant by the Government of Chhattisgarh providing annual financial support directly to landless agricultural labour households, Charwahas, Baigas, and rural artisans who depend on farm wages without owning land.',
    objectives: [
      'Ensure direct social and economic security for landless rural farm labour households excluded from land-based farmer schemes.',
      'Recognize rural farm support workers including village Charwahas, blacksmiths, carpenters, and forest produce collectors.',
      'Deliver annual cash support directly into Aadhaar-linked bank accounts.',
    ],
    benefits:
      'Direct financial assistance of ₹10,000 per year (updated under state scheme enhancement) per eligible landless agricultural labour family via Direct Benefit Transfer.',
    eligibilitySummary:
      'Permanent resident families of rural Chhattisgarh engaged as landless agricultural labourers where no family member owns agricultural land or holds a regular government job/income-tax status.',
    eligibilityRules: {
      states: ['Chhattisgarh'],
      farmerCategories: ['Landless / Tenant'],
      maxLandAcres: 0,
      department: 'Department of Revenue & Disaster Management / Panchayat, Chhattisgarh',
      status: 'Active',
      referenceUrl: 'https://revenue.cg.nic.in/',
      notes: [
        'Neither the applicant nor any family member should own cultivable land in revenue records.',
        'Verification is carried out through Gram Panchayat Secretary and Tehsildar portals.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Chhattisgarh Residence Proof',
      'Ration Card / Family ID',
      'Landless Household Affidavit verified by Gram Panchayat / Patwari',
      'Aadhaar-linked Bank Account Passbook',
    ],
    applicationProcedure: [
      'Obtain the application form from your Gram Panchayat / Janpad Panchayat or check cgstate.gov.in notifications.',
      'Submit identity, ration card, and bank passbook copies for Panchayat and Tehsildar verification.',
      'Once approved in the Gram Sabha verified beneficiary list, ₹10,000/year is credited via DBT.',
    ],
    officialUrl: 'https://cgstate.gov.in/',
    logoUrl: '/src/assets/images/schemes/chhattisgarh-bhumiheen-krishi-majdoor.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 6. GOA (2 new)
  {
    slug: 'goa-assured-price-agri-produce',
    name: 'Goa Assured Price for Agricultural Produce Scheme',
    shortName: 'Goa Assured Price',
    governmentLevel: 'State',
    stateName: 'Goa',
    category: 'Agricultural Marketing',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
    overview:
      'Price-stabilization and marketing support scheme by the Directorate of Agriculture, Government of Goa, guaranteeing minimum support prices for paddy, coconut, arecanut, oil palm, cashew, and sugarcane growers through direct deficiency payouts.',
    objectives: [
      'Shield Goan farmers against volatile market drops below State-fixed guaranteed minimum prices.',
      'Promote active cultivation of paddy, local horticultural coconuts, cashews, and pulses.',
      'Transfer assured price differential support rapidly into farmers’ bank accounts.',
    ],
    benefits:
      'Guaranteed State Support Price benchmark (e.g., ₹20–₹22/kg paddy assurance, ₹14–₹15 per coconut, ₹150/kg cashew nut, and ₹225–₹300/kg arecanut benchmarks) with price-deficiency reimbursement paid via DBT per eligible Krishi Card quantity.',
    eligibilitySummary:
      'Resident farmers and registered tenants cultivating notified crops in Goa holding a valid Goa Krishi Card and selling produce through verified channels.',
    eligibilityRules: {
      states: ['Goa'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Landless / Tenant'],
      department: 'Directorate of Agriculture, Government of Goa',
      status: 'Active',
      referenceUrl: 'https://www.agri.goa.gov.in/',
      notes: [
        'Valid Goa Krishi Card is mandatory to claim seasonal assured price payouts.',
        'Acreage and actual harvested yield bills are verified by Taluka Zonal Agricultural Officers.',
      ],
    },
    requiredDocuments: [
      'Goa Krishi Card & Aadhaar Card',
      'Land Record (Form I & XIV) or Tenancy Agreement',
      'Sale Receipts from Goa State Horticulture / Cooperatives / Authorized Mandis',
      'Bank Passbook Details',
    ],
    applicationProcedure: [
      'Visit the official Directorate of Agriculture Goa mKrishi portal (mkrishi.goa.gov.in), www.agri.goa.gov.in, or your local Zonal Agricultural Office (ZAO) to keep your Krishi Card active.',
      'Submit crop cultivation declaration and verified sale receipts within the notified crop marketing window.',
      'Price support difference between prevailing rate and assured benchmark is credited via DBT.',
    ],
    officialUrl: 'https://mkrishi.goa.gov.in/',
    logoUrl: '/src/assets/images/schemes/goa-assured-price-agri-produce.png',
    lastVerifiedDate: '2026-12-10',
    isPopular: false,
  },
  {
    slug: 'goa-kamdhenu-dairy-scheme',
    name: 'Goa Kamdhenu Scheme (Sudharit) Dairy Development',
    shortName: 'Goa Kamdhenu',
    governmentLevel: 'State',
    stateName: 'Goa',
    category: 'Dairy, Livestock & Fisheries',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
    overview:
      'Flagship state dairy self-reliance scheme by the Department of Animal Husbandry & Veterinary Services, Government of Goa, subsidizing purchase of milch cows and buffaloes alongside cattle-shed and fodder support.',
    objectives: [
      'Boost local fresh milk production and rural dairy entrepreneurship in Goa.',
      'Provide up to 50%–75% capital subsidy on milch animals to dairy farmers and SC/ST households.',
      'Ensure livestock health insurance and veterinary support alongside dairy cooperative marketing.',
    ],
    benefits:
      '50% capital subsidy (75% for SC/ST applicants) on purchase of 2 to 10 high-yielding milch cows or buffaloes (unit cost ₹70,000–₹80,000 per animal) plus cattle-shed and insurance assistance.',
    eligibilitySummary:
      'Permanent resident dairy farmers, cooperative milk society members, and unemployed rural youth in Goa (15+ years state residency) having shed space for cattle.',
    eligibilityRules: {
      states: ['Goa'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
      department: 'Dept. of Animal Husbandry & Veterinary Services, Government of Goa',
      status: 'Active',
      referenceUrl: 'https://www.agri.goa.gov.in/',
      notes: [
        'Animals must be procured from approved cattle markets outside Goa with veterinary health certification and ear-tagging.',
        'Cooperative dairy membership (Goa Dairy / Sumul) facilitates smooth milk procurement and subsidy monitoring.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & 15-Year Residence Certificate of Goa',
      'Veterinary Training / Dairy Shed Availability Proof',
      'Caste Certificate (for 75% SC/ST subsidy slab)',
      'Bank Loan Sanction / Account Mandate Form',
    ],
    applicationProcedure: [
      'Apply online through goaonline.gov.in or contact your nearest Government Veterinary Dispensary.',
      'Complete shed feasibility verification and obtain bank/department approval for unit size.',
      'Purchase tagged, insured milch animals verified by Veterinary Officers to trigger subsidy release.',
    ],
    officialUrl: 'https://goaonline.gov.in/',
    logoUrl: '/src/assets/images/schemes/goa-kamdhenu-dairy-scheme.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 7. GUJARAT (2 new)
  {
    slug: 'gujarat-mukhyamantri-kisan-sahay',
    name: 'Gujarat Mukhyamantri Kisan Sahay Yojana (MKSY)',
    shortName: 'Gujarat Kisan Sahay',
    governmentLevel: 'State',
    stateName: 'Gujarat',
    category: 'Crop Relief & Inputs',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Zero-premium Kharif crop-loss compensation scheme by the Government of Gujarat protecting farmers against drought, excess rainfall, and unseasonal rains through direct per-hectare DBT grants.',
    objectives: [
      'Deliver state-funded Kharif weather-risk protection without collecting any insurance premium from farmers.',
      'Extend rapid compensation up to 4 hectares per holding when seasonal calamity thresholds occur.',
      'Include tribal forest-right (Van Adhikar Patra) cultivators alongside revenue landholders.',
    ],
    benefits:
      'Direct calamity relief of ₹20,000 per hectare for 33%–60% crop loss and ₹25,000 per hectare for above 60% crop loss, up to a maximum of 4 hectares (up to ₹1,00,000 max per Kharif season when notified).',
    eligibilitySummary:
      'Resident farmers in Gujarat holding 8-A revenue land accounts or Forest Rights Act (Sanad) land in blocks notified for Kharif weather calamity.',
    eligibilityRules: {
      states: ['Gujarat'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Large (> 10 ha)'],
      minLandAcres: 0.1,
      department: 'Department of Agriculture, Farmers Welfare & Co-operation, Gujarat',
      status: 'Active',
      referenceUrl: 'https://agri.gujarat.gov.in/',
      notes: [
        'Triggered automatically during Kharif seasons when State Revenue/Agriculture notifies eligible drought or excess-rain talukas.',
        'Farmers do not pay any premium; e-Gram Kendra applications open following calamity notification.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Mobile Number',
      'Land Extract (7/12 and 8-A Khata) or Tribal Sanad',
      'Kharif Crop Sowing Entry (Panchayat / E-Dhara)',
      'Aadhaar-linked Bank Account Details',
    ],
    applicationProcedure: [
      'Check disaster/calamity taluka notifications on krp.gujarat.gov.in or agri.gujarat.gov.in.',
      'Visit your village Gram Panchayat (e-Gram / VCE) with 7/12, 8-A, and Aadhaar to register your Kharif loss claim.',
      'After Gram Sevak survey verification, relief compensation is transferred directly via DBT.',
    ],
    officialUrl: 'https://krp.gujarat.gov.in/',
    logoUrl: '/src/assets/images/schemes/gujarat-mukhyamantri-kisan-sahay.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'gujarat-prakrutik-krishi-cow-subsidy',
    name: 'Gujarat Desi Cow Maintenance Assistance for Natural Farming',
    shortName: 'Gujarat Desi Cow Aid',
    governmentLevel: 'State',
    stateName: 'Gujarat',
    category: 'Organic & Natural Farming',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
    overview:
      'State natural farming support scheme via i-Khedut, Government of Gujarat, providing recurring monthly fodder & maintenance grants for keeping an indigenous (Desi) cow to prepare Jeevamrut & Ghanajeevamrut on-farm.',
    objectives: [
      'Encourage every farming household to adopt zero-chemical natural farming using indigenous cow dung and urine.',
      'Offset annual fodder and maintenance costs of keeping one native Gir/Kankrej cow.',
      'Improve soil organic carbon and eliminate synthetic chemical residues in state farm produce.',
    ],
    benefits:
      'Monthly financial assistance of ₹900 per month (₹10,800 per year) credited quarterly into the beneficiary’s bank account for maintaining one registered indigenous cow tied to certified natural farming plots.',
    eligibilitySummary:
      'Farmers in Gujarat holding valid 8-A cultivable land who own an ear-tagged indigenous cow and receive natural farming training.',
    eligibilityRules: {
      states: ['Gujarat'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
      farmingTypes: ['Organic', 'Mixed (Organic & Modern)', 'Traditional / Rainfed'],
      department: 'Gujarat Natural Farming Development Board / Dept. of Agriculture',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/',
      notes: [
        'One indigenous (Desi) cow per farming family is eligible; cow must carry an INAPH / Livestock ear-tag.',
        'Cultivator must commit to practising chemical-free natural farming on enrolled land plots.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Gujarat i-Khedut Login',
      'Land Record (7/12 and 8-A Khata)',
      'Desi Cow Ear-Tag ID (INAPH / Pashudhan Card)',
      'Bank Passbook & Natural Farming Training Undertaking',
    ],
    applicationProcedure: [
      'Log in to ikhedut.gujarat.gov.in under "Natural Farming / Pashupalan Schemes".',
      'Apply for the Desi Cow Maintenance Assistance scheme with your 8-A land number and ear-tag ID.',
      'Submit physical printout to the Taluka ATMA / Agriculture Officer; quarterly DBT ₹2,700 transfers commence post inspection.',
    ],
    officialUrl: 'https://ikhedut.gujarat.gov.in/',
    logoUrl: '/src/assets/images/schemes/gujarat-prakrutik-krishi-cow-subsidy.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 8. HARYANA (2 new)
  {
    slug: 'haryana-bhavantar-bharpayee-yojana',
    name: 'Haryana Bhavantar Bharpayee Yojana (BBY – Horticulture & Bajra)',
    shortName: 'Haryana Bhavantar',
    governmentLevel: 'State',
    stateName: 'Haryana',
    category: 'Agricultural Marketing',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Pioneering price-deficiency compensation scheme by the Government of Haryana protecting fruit, vegetable, and spice growers (and notified Bajra crops) whenever mandi wholesale prices drop below State-fixed Protected Prices.',
    objectives: [
      'Insulate vegetable, fruit, and spice cultivators from seasonal market gluts and distress sales.',
      'Encourage crop diversification away from water-intensive grains toward high-value horticulture.',
      'Compensate the difference between Protected Price and weighted mandi sale price automatically via DBT.',
    ],
    benefits:
      'Full price-difference compensation (difference between State Fixed Protected Price and actual average market price at notified e-NAM/Haryana mandis during the crop window) across 21+ horticulture crops including tomato, potato, onion, cauliflower, carrot, kinnow, and guava.',
    eligibilitySummary:
      'Resident farmers and registered lease cultivators of Haryana who enroll sown horticulture acreage on Meri Fasal Mera Byora and sell produce through notified Haryana mandis with J-Form receipts.',
    eligibilityRules: {
      states: ['Haryana'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Large (> 10 ha)'],
      minLandAcres: 0.25,
      department: 'Department of Horticulture & HSAMB, Government of Haryana',
      status: 'Active',
      referenceUrl: 'https://hortharyana.gov.in/',
      notes: [
        'Compulsory pre-harvest registration on Meri Fasal Mera Byora / BBY portal is required during seasonal windows.',
        'J-Form mandi gate sale receipt determines verified marketed quantity within fixed per-acre yield caps.',
      ],
    },
    requiredDocuments: [
      'Parivar Pehchan Patra (PPP ID) & Aadhaar Card',
      'Meri Fasal Mera Byora Crop Registration Receipt',
      'Mandi Gate Pass & J-Form Sale Receipt',
      'PPP-verified Aadhaar-seeded Bank Account',
    ],
    applicationProcedure: [
      'Register crop sowing area on fasal.haryana.gov.in and bby.hortharyana.gov.in before the seasonal deadline.',
      'Obtain departmental area verification and sell produce at notified Haryana APMC mandis with a J-Form.',
      'If daily weighted mandi prices fall below Protected Price, deficiency payout is credited automatically via DBT.',
    ],
    officialUrl: 'https://bby.hortharyana.gov.in/',
    logoUrl: '/src/assets/images/schemes/haryana-bhavantar-bharpayee-yojana.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'haryana-mukhyamantri-bagwani-bima',
    name: 'Haryana Mukhyamantri Bagwani Bima Yojana (MBBY)',
    shortName: 'Bagwani Bima HR',
    governmentLevel: 'State',
    stateName: 'Haryana',
    category: 'Crop Insurance',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Weather-damage assurance scheme by the Department of Horticulture, Government of Haryana, compensating horticulture farmers against yield losses from hailstorms, frost, fire, floods, or sudden heatwaves across 47+ notified fruits, vegetables, and spices.',
    objectives: [
      'Safeguard perishable horticulture crops often excluded from standard grain insurance.',
      'Provide affordable lump-sum assured coverage at nominal 2.5% farmer contribution.',
      'Verify field damage rapidly through district horticulture survey teams.',
    ],
    benefits:
      'Risk coverage up to ₹30,000/acre for vegetables/spices (farmer premium ₹750/acre) and ₹40,000/acre for fruit orchards (farmer premium ₹1,000/acre); losses compensated in 4 tiers (25%, 50%, 75%, 100%) up to full assured sum.',
    eligibilitySummary:
      'Farmers in Haryana growing any of the 47 notified fruit, vegetable, or spice crops and registered on the Meri Fasal Mera Byora portal.',
    eligibilityRules: {
      states: ['Haryana'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Large (> 10 ha)'],
      minLandAcres: 0.25,
      department: 'Department of Horticulture, Government of Haryana',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/schemes/mbbiy',
      notes: [
        'Covers 47 notified crops including tomato, onion, potato, garlic, mango, kinnow, guava, ber, turmeric, and flowers.',
        'Loss claims are assessed per acre across 4 severity slabs following weather events.',
      ],
    },
    requiredDocuments: [
      'Parivar Pehchan Patra (PPP ID) & Aadhaar Card',
      'Meri Fasal Mera Byora Land & Crop Registration',
      'Nominal Premium Receipt (2.5% of assured amount)',
      'Bank Passbook linked to PPP',
    ],
    applicationProcedure: [
      'Log in to hortharyana.gov.in / fasal.haryana.gov.in and select "Mukhyamantri Bagwani Bima Yojana".',
      'Enroll your horticulture plots and pay the nominal ₹750/acre or ₹1,000/acre contribution online.',
      'In case of weather damage, submit a claim within 72 hours for District Horticulture Officer survey and DBT payout.',
    ],
    officialUrl: 'https://hortharyana.gov.in/',
    logoUrl: '/src/assets/images/schemes/haryana-mukhyamantri-bagwani-bima.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 9. HIMACHAL PRADESH (2 new)
  {
    slug: 'himachal-pradesh-khet-sanrakshan',
    name: 'Himachal Pradesh Mukhyamantri Krishi Utpadan Sanrakshan Yojana (Solar Fencing & Anti-Hail)',
    shortName: 'HP Khet Sanrakshan',
    governmentLevel: 'State',
    stateName: 'Himachal Pradesh',
    category: 'Horticulture & Inputs',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
    overview:
      'Hill crop protection scheme by the Government of Himachal Pradesh providing substantial subsidies for solar-powered perimeter fencing (against wild animals and stray cattle) and anti-hail nets protecting apple & stone-fruit orchards.',
    objectives: [
      'Prevent wild animal, monkey, and stray cattle destruction of standing hill crops and vegetables.',
      'Safeguard high-value apple and fruit orchards from spring hailstorm damage via anti-hail nets.',
      'Lower installation costs through high state subsidies for individual and community clusters.',
    ],
    benefits:
      '80% subsidy for individual farmers (85% for groups of 3+ farmers on composite fencing) on solar power fencing systems, plus 80% subsidy on anti-hail nets and support structures up to state ceiling limits.',
    eligibilitySummary:
      'Bonafide farmers and orchardists in Himachal Pradesh owning agricultural/horticultural land vulnerable to wildlife intrusion or hailstorm damage.',
    eligibilityRules: {
      states: ['Himachal Pradesh'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
      department: 'Department of Agriculture & Horticulture, Government of Himachal Pradesh',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/schemes/mmksyhp',
      notes: [
        'Group solar fencing (minimum 3 adjoining farmers) enjoys an enhanced 85% capital subsidy.',
        'Equipment must meet departmental specification standards and undergo geo-tagged field inspection.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Bonafide Himachali Certificate',
      'Land Record (Jamabandi & Aks Shajra / Tatima)',
      'Joint Consent Undertaking (for 85% community fencing)',
      'Bank Account Passbook Details',
    ],
    applicationProcedure: [
      'Visit agriculture.hp.gov.in or submit your application at the Block Agriculture / Horticulture Development Office.',
      'Get your perimeter plot inspected by the Agriculture Development Officer (ADO) for feasibility.',
      'Install approved solar fencing/anti-hail nets post administrative sanction to receive 80%–85% DBT reimbursement.',
    ],
    officialUrl: 'https://agriculture.hp.gov.in/',
    logoUrl: '/src/assets/images/schemes/himachal-pradesh-khet-sanrakshan.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'himachal-pradesh-him-unnati',
    name: 'Himachal Pradesh HIM Unnati Cluster-Based Agricultural Development Scheme',
    shortName: 'HIM Unnati HP',
    governmentLevel: 'State',
    stateName: 'Himachal Pradesh',
    category: 'Crop Diversification',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
    overview:
      'Integrated cluster-farming mission by the Department of Agriculture, Government of Himachal Pradesh, consolidating existing state programmes into market-oriented production clusters for off-season vegetables, cash crops, pulses, millets, and dairy.',
    objectives: [
      'Transform fragmented hill terraces into viable commodity-specific cluster farms.',
      'Provide end-to-end inputs, soil testing, micro-irrigation, and grading infrastructure at cluster level.',
      'Connect cluster Farmer Producer Companies directly with urban wholesale buyers and MSP channels.',
    ],
    benefits:
      'Cluster infrastructure, subsidized certified seeds, soil health amendments, protected cultivation inputs, and marketing linkages delivered to participating cluster farmers across 2,600+ village clusters.',
    eligibilitySummary:
      'Resident farmers, women Self-Help Groups, and Farmer Producer Organizations across Himachal Pradesh participating in Gram Panchayat-level commodity clusters.',
    eligibilityRules: {
      states: ['Himachal Pradesh'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
      department: 'Department of Agriculture, Government of Himachal Pradesh',
      status: 'Active',
      referenceUrl: 'https://hp.gov.in/',
      notes: [
        'Clusters cover vegetables, potatoes, ginger, garlic, millets, natural farming, and milk production.',
        'Farmers enroll through local Krishi Vikas Sanghs and Block Agriculture Offices.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Bonafide Himachali Proof',
      'Jamabandi Land Copy',
      'Cluster / Farmer Society Membership Form',
      'Bank Passbook Copy',
    ],
    applicationProcedure: [
      'Check HIM Unnati cluster notifications on agriculture.hp.gov.in or your Block Agriculture Office.',
      'Join or register your local agricultural cluster with land details and crop preference.',
      'Access subsidized cluster inputs, training, and marketing support approved in the district action plan.',
    ],
    officialUrl: 'https://agriculture.hp.gov.in/',
    logoUrl: '/src/assets/images/schemes/himachal-pradesh-him-unnati.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 10. JHARKHAND (2 new)
  {
    slug: 'jharkhand-birsa-harit-gram-yojana',
    name: 'Jharkhand Birsa Harit Gram Yojana (BHGY)',
    shortName: 'Birsa Harit Gram',
    governmentLevel: 'State',
    stateName: 'Jharkhand',
    category: 'Horticulture & Inputs',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Landless / Tenant'],
    overview:
      'Agroforestry and fruit orchard livelihood programme by the Rural Development Department, Government of Jharkhand, in convergence with MGNREGA, converting fallow uplands into high-income mango, guava, timber, and lemon orchards.',
    objectives: [
      'Transform unproductive upland fallow plots into lifelong income-generating fruit orchards.',
      'Support SC/ST, smallholders, elderly/widow-headed households, and Didis with saplings, fencing, and wage maintenance.',
      'Enhance green cover and sustainable intercropping with vegetables and pulses.',
    ],
    benefits:
      'Free quality fruit saplings (mango, guava, lemon, jackfruit, timber) for 0.5 to 5 acres, organic pits & fertilizer inputs, MGNREGA wage support for pit digging/maintenance over 3 years, plus fencing/irrigation pond convergence.',
    eligibilitySummary:
      'Rural farming families, MGNREGA job-card holders, women SHG members (Didis), and smallholders in Jharkhand owning at least 0.5 acre of fallow/cultivable upland (or community land with usufruct rights).',
    eligibilityRules: {
      states: ['Jharkhand'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
      minLandAcres: 0.5,
      department: 'Department of Rural Development (MGNREGA Cell), Government of Jharkhand',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/schemes/bhgy',
      notes: [
        'Each selected beneficiary receives saplings and maintenance wages for up to 5 acres (minimum 0.5 acre unit).',
        'Farmers retain 100% ownership and revenue from fruit and timber harvests.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & MGNREGA Job Card',
      'Land Record (Khatiyan / RoR / Vanshavali or Community Land Consent)',
      'Bank / Post Office Passbook',
      'Gram Sabha Resolution Copy',
    ],
    applicationProcedure: [
      'Apply through your Gram Panchayat / Block Development Officer (BDO) or Sakhi Mandal (JSLPS) via Gram Sabha selection.',
      'Complete land site measurement and MGNREGA muster roll enrollment for pit excavation.',
      'Receive saplings, bio-inputs, and wage payments directly into bank accounts over the 3-year establishment phase.',
    ],
    officialUrl: 'https://www.jharkhand.gov.in/',
    logoUrl: '/src/assets/images/schemes/jharkhand-birsa-harit-gram-yojana.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'jharkhand-mukhyamantri-pashudhan-vikas',
    name: 'Jharkhand Mukhyamantri Pashudhan Vikas Yojana (MPVY)',
    shortName: 'Jharkhand Pashudhan',
    governmentLevel: 'State',
    stateName: 'Jharkhand',
    category: 'Dairy, Livestock & Fisheries',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Landless / Tenant'],
    overview:
      'Statewide livestock asset subsidy scheme by the Department of Agriculture, Animal Husbandry & Co-operative, Government of Jharkhand, providing dairy cows, goats, pigs, and backyard poultry units at 50%–90% subsidy.',
    objectives: [
      'Supplement income and household nutrition of rural landless, tribal, widow, and smallholder families.',
      'Provide up to 90% subsidy to destitute/widow/divyang beneficiaries and 75% to SC/ST/BPL families.',
      'Strengthen milk, meat, and egg production across all 24 districts of Jharkhand.',
    ],
    benefits:
      'Tiered government capital subsidy of 90% for widows/divyang/destitute women, 75% for SC/ST/BPL households, and 50% for general eligible beneficiaries on 2-cow dairy, 5-goat, 5-pig, and broiler/duckery units.',
    eligibilitySummary:
      'Permanent resident rural farmers, women SHG members, widows, and BPL/SC/ST livestock keepers in Jharkhand recommended by Gram Sabha and Block Veterinary Officers.',
    eligibilityRules: {
      states: ['Jharkhand'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Landless / Tenant'],
      department: 'Directorate of Animal Husbandry, Government of Jharkhand',
      status: 'Active',
      referenceUrl: 'https://www.jharkhand.gov.in/',
      notes: [
        'One livestock unit per beneficiary household is sanctioned based on Gram Sabha priority.',
        'Purchased animals undergo mandatory insurance and health tagging at delivery camps.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Jharkhand Domicile / Caste Certificate',
      'Ration Card / BPL Proof (or Widow / Divyang Certificate for 90% slab)',
      'Bank Passbook & Photograph',
      'Gram Sabha Approval & Livestock Shed Undertaking',
    ],
    applicationProcedure: [
      'Collect the MPVY form from your Block Animal Husbandry Officer (BAHO) or Gram Panchayat Vikas Kendra.',
      'Submit Aadhaar, caste/category proof, and unit choice for Gram Sabha & Block Screening approval.',
      'Deposit beneficiary margin (10%–50%) upon selection and collect insured livestock at the veterinary camp.',
    ],
    officialUrl: 'https://www.jharkhand.gov.in/',
    logoUrl: '/src/assets/images/schemes/jharkhand-mukhyamantri-pashudhan-vikas.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 11. KARNATAKA (2 new)
  {
    slug: 'karnataka-raitha-vidya-nidhi',
    name: 'Karnataka Chief Minister Raitha Vidya Nidhi Scholarship',
    shortName: 'Raitha Vidya Nidhi',
    governmentLevel: 'State',
    stateName: 'Karnataka',
    category: 'Farmer Pension & Welfare',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
    overview:
      'Higher-education scholarship scheme by the Department of Agriculture, Government of Karnataka, providing direct annual cash scholarships to children of farmers (and registered agricultural labourers) pursuing post-matriculation studies.',
    objectives: [
      'Encourage children of farming households to complete PUC, ITI, Diploma, Degree, and Postgraduate education.',
      'Ease educational expenses of rural agricultural families via annual DBT transfers.',
      'Integrate land/FRUITS verification directly with Karnataka State Scholarship Portal (SSP).',
    ],
    benefits:
      'Annual scholarship ranging from ₹2,500 (PUC/ITI/Diploma) and ₹5,000–₹7,500 (BA/BSc/BCom/LLB/Nursing) up to ₹10,000–₹11,000 per year for MBBS/BE/Postgraduate courses (extra ₹500 for female students), credited directly via DBT.',
    eligibilitySummary:
      'Children of resident landholding farmers (holding FRUITS Farmer ID) or eligible agricultural worker households in Karnataka pursuing recognized post-10th courses.',
    eligibilityRules: {
      states: ['Karnataka'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Landless / Tenant'],
      department: 'Department of Agriculture & Higher Education (SSP), Government of Karnataka',
      status: 'Active',
      referenceUrl: 'https://raitamitra.karnataka.gov.in/',
      notes: [
        'Parents must hold a valid Karnataka FRUITS Farmer ID linked with agricultural land records (or notified worker ID).',
        'Student can receive Raitha Vidya Nidhi even alongside other single eligible merit scholarships.',
      ],
    },
    requiredDocuments: [
      'Student & Parent Aadhaar Cards',
      'Parent Karnataka FRUITS ID (Farmer ID)',
      'College Admission / Bonafide Study Certificate & Previous Marksheet',
      'Student Aadhaar-seeded Bank Account',
    ],
    applicationProcedure: [
      'Ensure the parent’s FRUITS Farmer ID is updated with RTC records at your local Raitha Samparka Kendra.',
      'Log in to ssp.postmatric.karnataka.gov.in and apply for Post-Matric / Raitha Vidya Nidhi scholarship.',
      'Validate SATS/University study details; scholarship funds are transferred automatically to the student’s bank account.',
    ],
    officialUrl: 'https://ssp.postmatric.karnataka.gov.in/',
    logoUrl: '/src/assets/images/schemes/karnataka-raitha-vidya-nidhi.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'karnataka-yashaswini-health-scheme',
    name: 'Karnataka Yashaswini Cooperative Farmers Health Care Scheme',
    shortName: 'Yashaswini KA',
    governmentLevel: 'State',
    stateName: 'Karnataka',
    category: 'Farmer Pension & Welfare',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
    overview:
      'Self-funded and State-backed cashless health insurance scheme implemented by the Department of Cooperation, Government of Karnataka, offering ₹5 lakh annual surgical & secondary medical cover for cooperative farmer families.',
    objectives: [
      'Protect cooperative agricultural and dairy society families against catastrophic hospital surgery bills.',
      'Provide cashless treatment across over 1,650 surgical procedures at network hospitals across Karnataka.',
      'Keep annual family contribution ultra-affordable with State Government co-funding.',
    ],
    benefits:
      'Cashless surgical and medical insurance coverage up to ₹5,00,000 per family per year across network hospitals for over 1,650 listed procedures; nominal annual contribution ₹500 for rural family of 4 (waived/subsidized for SC/ST members).',
    eligibilitySummary:
      'Members (and their families) of Agricultural Cooperative Societies, Milk Producers Societies (KMF), Weaver, Fisheries, or Self-Help Groups in Karnataka.',
    eligibilityRules: {
      states: ['Karnataka'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Landless / Tenant'],
      department: 'Department of Co-operation (Yashaswini Trust), Government of Karnataka',
      status: 'Active',
      referenceUrl: 'https://raitamitra.karnataka.gov.in/',
      notes: [
        'Applicant must be an active member of a registered rural cooperative or cooperative milk society for at least 3 months.',
        'SC/ST cooperative members receive subsidized/free annual renewal subject to state budget rules.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Ration Card (Family Members List)',
      'Cooperative Society / Milk Producers Society Membership Certificate',
      'Passport-size Photographs & Caste Certificate (if SC/ST)',
      'Nominal Annual Enrollment Receipt',
    ],
    applicationProcedure: [
      'Check enrollment drives on sahakara.karnataka.gov.in or visit your local PACS / Milk Producers Cooperative Society.',
      'Submit family Aadhaar & Ration Card details and pay the annual nominal ₹500 family share.',
      'Receive your Yashaswini Health Card for cashless care at empaneled network hospitals.',
    ],
    officialUrl: 'https://sahakara.karnataka.gov.in/',
    logoUrl: '/src/assets/images/schemes/karnataka-yashaswini-health-scheme.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 12. KERALA (2 new)
  {
    slug: 'kerala-paddy-royalty-scheme',
    name: 'Kerala Paddy Cultivation Royalty Scheme',
    shortName: 'Kerala Paddy Royalty',
    governmentLevel: 'State',
    stateName: 'Kerala',
    category: 'Income Support',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
    overview:
      'State wetland conservation and ecological incentive by the Department of Agriculture Development & Farmers’ Welfare, Government of Kerala, paying direct annual cash royalty per hectare to preserve paddy wetlands without conversion.',
    objectives: [
      'Prevent conversion of ecologically vital paddy wetlands into non-agricultural commercial land.',
      'Reward active paddy landholders and Padasekhara Samithi cultivators for preserving groundwater recharge.',
      'Supplement crop income in Kuttanad, Palakkad, Thrissur Kole, and Malabar rice belts.',
    ],
    benefits:
      'Direct financial conservation royalty of ₹2,000 per hectare per year credited via DBT to owners cultivating paddy or keeping notified paddy wetlands un-reclaimed and actively farmed.',
    eligibilitySummary:
      'Paddy landholders and cultivating groups in Kerala owning or maintaining registered paddy wetlands (Nilam) verified by local Krishi Bhavan and AIMS portal.',
    eligibilityRules: {
      states: ['Kerala'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Landless / Tenant'],
      minLandAcres: 0.1,
      department: 'Dept. of Agriculture Development & Farmers’ Welfare, Kerala',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/',
      notes: [
        'Landowners leasing paddy fields to Padasekhara Samithis / tenant collectives are also covered when wetland remains under rice cultivation.',
        'Registration on the Kerala AIMS portal via local Krishi Bhavan is compulsory.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Kerala AIMS Portal Registration',
      'Land Tax Receipt showing Paddy Land (Nilam) Classification',
      'Padasekhara Samithi / Krishi Bhavan Cultivation Certification',
      'Bank Passbook Details',
    ],
    applicationProcedure: [
      'Visit keralaagriculture.gov.in (AIMS Portal) or apply at your Grama Panchayat Krishi Bhavan.',
      'Submit latest land tax receipt and paddy wetland confirmation details.',
      'After Agricultural Officer verification of wetland preservation/paddy farming, ₹2,000/ha is credited via DBT.',
    ],
    officialUrl: 'https://keralaagriculture.gov.in/',
    logoUrl: '/src/assets/images/schemes/kerala-paddy-royalty-scheme.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'kerala-karshaka-welfare-pension',
    name: 'Kerala Karshaka & Karshaka Thozhilali Welfare Pension Scheme',
    shortName: 'Kerala Farmer Pension',
    governmentLevel: 'State',
    stateName: 'Kerala',
    category: 'Farmer Pension & Welfare',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Landless / Tenant'],
    overview:
      'Social security welfare fund and monthly retirement pension scheme operated by the Kerala Farmers’ Welfare Fund Board (Karshaka Kshemanidhi) and Kerala Agricultural Workers’ Welfare Fund Board for senior farmers and farm labourers.',
    objectives: [
      'Guarantee monthly old-age pension security to active Kerala farmers and landless farm workers aged 60+.',
      'Provide marriage assistance, maternity grants, educational scholarships, and medical/death benefits to fund members.',
      'Recognize agriculture and allied dairy/beekeeping livelihoods as formal pensionable work.',
    ],
    benefits:
      'Monthly welfare pension (₹1,600/month under Social Security Welfare Board norms, plus variable Karshaka Kshemanidhi contributory pension and family/medical welfare grants up to ₹25,000–₹1,00,000 for active members).',
    eligibilitySummary:
      'Resident farmers (owning/leasing up to 15 acres, age 18–55 at entry) and agricultural workers (age 18–55 at entry) in Kerala whose primary livelihood is farming or farm labour.',
    eligibilityRules: {
      states: ['Kerala'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
      department: 'Kerala Farmers’ Welfare Fund Board (Karshaka Kshemanidhi), Kerala',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/',
      notes: [
        'Members contribute nominal monthly dues (matched by Government grant) for at least 5 years to qualify for pension at 60.',
        'Covers food crop farmers, horticulture growers, dairy/goat farmers, and agricultural labourers.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Age Proof',
      'Kerala Agriculture / Krishi Bhavan Farmer Activity Certificate',
      'Income Certificate & Land/Lease Copy',
      'Bank Passbook & Passport Photograph',
    ],
    applicationProcedure: [
      'Register online through Kerala Farmers’ Welfare Board via keralaagriculture.gov.in or your local Akshaya Centre / Krishi Bhavan.',
      'Pay the nominal monthly member subscription after Agricultural Officer eligibility confirmation.',
      'Apply for monthly pension upon turning 60 or claim family/health grants when needed.',
    ],
    officialUrl: 'https://keralaagriculture.gov.in/',
    logoUrl: '/src/assets/images/schemes/kerala-karshaka-welfare-pension.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 13. MADHYA PRADESH (2 new)
  {
    slug: 'madhya-pradesh-e-krishi-yantra-anudan',
    name: 'Madhya Pradesh E-Krishi Yantra Anudan Yojana',
    shortName: 'MP E-Krishi Yantra',
    governmentLevel: 'State',
    stateName: 'Madhya Pradesh',
    category: 'Farm Mechanization',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Online lottery and DBT farm-machinery subsidy portal operated by the Directorate of Agricultural Engineering, Government of Madhya Pradesh, offering 40%–50% capital grants on tractors, rotavators, seed drills, harvesters, and irrigation tools.',
    objectives: [
      'Deliver transparent, queue-free subsidy allotment on farm machinery through digital e-lottery.',
      'Offer higher 50% subsidy priority to small, marginal, SC, ST, and women farmers in Madhya Pradesh.',
      'Connect farmers directly with verified manufacturers and district agricultural engineering officers.',
    ],
    benefits:
      'Direct capital subsidy of 40% to 50% (category-based, capped per implement type) on power tillers, rotavators, happy seeders, threshers, combine harvesters, tractors (20+ HP), and irrigation equipment.',
    eligibilitySummary:
      'Permanent resident farmers of Madhya Pradesh owning agricultural land (tractor eligibility requires tractor registration for tractor-mounted tools) with active Aadhaar-linked bank accounts.',
    eligibilityRules: {
      states: ['Madhya Pradesh'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Large (> 10 ha)'],
      minLandAcres: 0.25,
      department: 'Directorate of Agricultural Engineering, Government of Madhya Pradesh',
      status: 'Active',
      referenceUrl: 'https://dbt.mpdage.mp.gov.in/',
      notes: [
        'Selected applicants must deposit a refundable Demand Draft security amount as per portal target notice.',
        'One farmer can avail tractor subsidy once in 7 years and implement subsidies every 5 years.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Samagra ID',
      'Land Record (Khasra / B-1 Khatauni Copy)',
      'Caste Certificate (for SC/ST 50% slab)',
      'Security Deposit DD & Tractor RC (for tractor-drawn implements)',
    ],
    applicationProcedure: [
      'Visit farmer.mpdage.mp.gov.in during open target notification windows and select your required machinery.',
      'Submit online Aadhaar biometric authentication (at CSC/MPOnline) along with prescribed DD details.',
      'After lottery selection and machine purchase from approved dealers, DBT subsidy is released post inspection.',
    ],
    officialUrl: 'https://farmer.mpdage.mp.gov.in/',
    logoUrl: '/src/assets/images/schemes/madhya-pradesh-e-krishi-yantra-anudan.png',
    lastVerifiedDate: '2026-12-10',
    isPopular: false,
  },
  {
    slug: 'madhya-pradesh-bhavantar-bhugtan',
    name: 'Madhya Pradesh Bhavantar Bhugtan Yojana (Price Deficiency Compensation)',
    shortName: 'MP Bhavantar Bhugtan',
    governmentLevel: 'State',
    stateName: 'Madhya Pradesh',
    category: 'Agricultural Marketing',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Agricultural price-deficiency payment mechanism operated by the Government of Madhya Pradesh during notified Kharif oilseed/pulse windows (such as Soybean), compensating farmers when modal mandi prices fall below Central Minimum Support Price (MSP).',
    objectives: [
      'Protect oilseed and pulse farmers against sudden harvest-season market price crashes below MSP.',
      'Enable farmers to sell produce freely in regulated MP Krishi Upaj Mandis without physical procurement bottlenecks.',
      'Credit price deficiency differences directly into registered farmers’ bank accounts.',
    ],
    benefits:
      'Direct payment of the difference between Government-notified MSP and the weighted average modal mandi rate (up to fixed district per-quintal yield caps) for eligible crops sold in MP mandis during notified windows.',
    eligibilitySummary:
      'Resident farmers of Madhya Pradesh who register sown notified crops (e.g., soybean) on the e-Uparjan portal and sell verified yields in authorized APMC mandis during the notified window.',
    eligibilityRules: {
      states: ['Madhya Pradesh'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Large (> 10 ha)'],
      minLandAcres: 0.25,
      department: 'Department of Farmer Welfare & Agriculture Development, Madhya Pradesh',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/',
      notes: [
        'Operates specifically for seasonally notified crops and dates announced by the MP State Cabinet.',
        'Pre-sale e-Uparjan registration and Patwari/Girdawari verification are mandatory before mandi sale.',
      ],
    },
    requiredDocuments: [
      'Samagra ID & Aadhaar Card',
      'e-Uparjan Crop Registration Slip',
      'Land Record (Khasra / B1) & Digital Crop Survey Entry',
      'Mandi Anubandh / Tulaawat Receipt & Bank Passbook',
    ],
    applicationProcedure: [
      'Check active Kharif/Rabi crop notifications on mpkrishi.mp.gov.in or your local PACS / MPOnline kiosk.',
      'Complete e-Uparjan registration before the cut-off date and get Khasra crop area verified.',
      'Sell produce at a regulated Krishi Upaj Mandi during the window; difference amount is credited via DBT.',
    ],
    officialUrl: 'https://mpkrishi.mp.gov.in/',
    logoUrl: '/src/assets/images/schemes/madhya-pradesh-bhavantar-bhugtan.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 14. MAHARASHTRA (2 new)
  {
    slug: 'maharashtra-magel-tyala-solar-pump',
    name: 'Maharashtra Magel Tyala Saur Krushi Pump Yojana',
    shortName: 'Magel Tyala Solar MH',
    governmentLevel: 'State',
    stateName: 'Maharashtra',
    category: 'Solar & Irrigation',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Flagship daytime solar irrigation scheme implemented by Maharashtra State Electricity Distribution Company (MSEDCL / Mahavitaran) guaranteeing off-grid solar agricultural pumps (3 HP to 7.5 HP) on demand to every eligible farmer with a water source.',
    objectives: [
      'Provide reliable daytime electricity-free irrigation independent of pending grid transformer connections.',
      'Deliver 90%–95% capital subsidy on solar pump installations across Maharashtra.',
      'Provide 5-year free repair, maintenance, and theft/weather insurance through empaneled solar vendors.',
    ],
    benefits:
      '90% capital subsidy for General category farmers (beneficiary pays just 10%) and 95% subsidy for SC/ST farmers (beneficiary pays 5%) on 3 HP (up to 2.5 acres), 5 HP (2.5–5 acres), and 7.5 HP (above 5 acres) DC solar pumps.',
    eligibilitySummary:
      'Resident farmers of Maharashtra owning cultivable agricultural land with a verified perennial water source (well, borewell, farm pond, or stream) without an existing grid agricultural connection.',
    eligibilityRules: {
      states: ['Maharashtra'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Large (> 10 ha)'],
      minLandAcres: 0.5,
      department: 'MSEDCL (Mahavitaran) & Energy Dept., Government of Maharashtra',
      status: 'Active',
      referenceUrl: 'https://mahadbt.maharashtra.gov.in/',
      notes: [
        'Pump capacity allotment is linked to landholding size (3 HP up to 2.5 acres; 5 HP up to 5 acres; 7.5 HP above 5 acres).',
        'Includes 5-year vendor warranty and insurance coverage.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Mobile Number',
      'Land Record (7/12 Utara & 8-A Extract)',
      'Water Source Certificate / NOC from Joint Holders (if shared land)',
      'Caste Certificate (for 95% SC/ST slab) & Passport Photo',
    ],
    applicationProcedure: [
      'Visit mahadiscom.in and open the "Magel Tyala Saur Krushi Pump Yojana" online application portal.',
      'Enter 7/12 survey details, Aadhaar, water source type, and preferred pump capacity.',
      'Post joint site survey approval, pay the 5%–10% beneficiary contribution online and select an empaneled vendor.',
    ],
    officialUrl: 'https://www.mahadiscom.in/',
    logoUrl: '/src/assets/images/schemes/maharashtra-magel-tyala-solar-pump.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: true,
  },
  {
    slug: 'maharashtra-pocra-krishi-sanjivani',
    name: 'Nanaji Deshmukh Krishi Sanjivani Prakalp (PoCRA)',
    shortName: 'PoCRA Krishi Sanjivani',
    governmentLevel: 'State',
    stateName: 'Maharashtra',
    category: 'Irrigation',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
    overview:
      'World Bank-assisted climate-resilient agriculture project implemented across drought-prone and saline villages of Vidarbha, Marathwada, and North Maharashtra by the Department of Agriculture, Maharashtra, subsidizing micro-irrigation, farm ponds, polyhouses, goat/poultry, and soil health reclamation.',
    objectives: [
      'Enhance climate resilience of smallholder farms in 5,000+ drought and salinity-affected villages.',
      'Subsidize water-saving drip/sprinkler sets, lined farm ponds (Shet Tale), shade-nets, and vermicompost units.',
      'Support Village Climate Resilient Management Committees (VCRMC) and Farmer Producer Companies.',
    ],
    benefits:
      'Direct DBT subsidies of 75% for Small & Marginal / SC / ST / Women / Divyang farmers and 65% for farmers holding 2–5 hectares across drip irrigation, lined farm ponds, polyhouses, seed production, sericulture, and goat/backyard poultry units.',
    eligibilitySummary:
      'Farmers (holding up to 5 ha, priority to up to 2 ha), landless households (for goat/poultry/sericulture), and FPOs residing in PoCRA Phase-I / Phase-II notified villages of Maharashtra.',
    eligibilityRules: {
      states: ['Maharashtra'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
      maxLandAcres: 12.35,
      department: 'Project on Climate Resilient Agriculture (PoCRA), Dept. of Agriculture MH',
      status: 'Active',
      referenceUrl: 'https://mahadbt.maharashtra.gov.in/',
      notes: [
        'Applies specifically to notified PoCRA project villages across drought-prone & Purna saline districts.',
        'Landless households in project villages can apply for small livestock, goat rearing, and apiculture grants.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Maharashtra PoCRA Portal Registration',
      'Land Record (7/12 & 8-A Extract)',
      'Caste / Divyang Certificate (if applicable)',
      'Aadhaar-linked Bank Account & VCRMC Verification',
    ],
    applicationProcedure: [
      'Register online at dbt.mahapocra.gov.in (linked via mahapocra.gov.in) using your Aadhaar number.',
      'Check whether your village is covered under PoCRA and select desired climate-resilient components.',
      'Await Gram Sabha VCRMC approval and Taluka pre-sanction before completing work for DBT reimbursement.',
    ],
    officialUrl: 'https://mahapocra.gov.in/',
    logoUrl: '/src/assets/images/schemes/maharashtra-pocra-krishi-sanjivani.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
];
