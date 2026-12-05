import type { SeedScheme } from './seedData.ts';

export const EXTRA_CENTRAL_SCHEMES: SeedScheme[] = [
  {
    slug: 'pm-kmy',
    name: 'Pradhan Mantri Kisan Maandhan Yojana (PM-KMY)',
    shortName: 'PM-KMY',
    governmentLevel: 'Central',
    stateName: 'All India',
    category: 'Farmer Pension & Welfare',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)'],
    overview:
      'Central Sector contributory pension scheme by the Ministry of Agriculture & Farmers Welfare in partnership with LIC to ensure old-age social security for small and marginal landholding farmers across India.',
    objectives: [
      'Provide an assured monthly old-age pension to small and marginal farmers after attaining 60 years of age.',
      'Offer a 100% matching Central Government contribution equal to the farmer’s monthly installment.',
      'Extend family pension protection of 50% to the spouse in case of the subscriber’s demise.',
    ],
    benefits:
      'Assured minimum pension of ₹3,000 per month upon reaching age 60 (with ₹1,500/month family pension for spouse). Monthly farmer contribution ranges from ₹55 to ₹200 based on entry age (18–40), matched equally by the Government of India.',
    eligibilitySummary:
      'Small and marginal farmers aged 18 to 40 years owning up to 2 hectares of cultivable land as per state/UT land records, not covered under NPS, ESIC, EPFO, or PM-SYM.',
    eligibilityRules: {
      states: ['All India'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)'],
      minLandAcres: 0.1,
      maxLandAcres: 4.94,
      department: 'Department of Agriculture & Farmers Welfare (MoA&FW)',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/schemes/pmkmy',
      notes: [
        'Entry age must be between 18 and 40 years; pension commences at age 60.',
        'Landholding must not exceed 2 hectares (approx. 4.94 acres) in state land records.',
        'PM-KISAN beneficiaries can opt to pay monthly contributions directly from their PM-KISAN grant.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card',
      'Saving Bank / Jan Dhan Account Passbook & IFSC',
      'Land Ownership Records (Up to 2 Hectares)',
      'PM-KISAN Beneficiary ID (if opting for auto-debit)',
    ],
    applicationProcedure: [
      'Visit maandhan.in or your nearest Common Service Centre (CSC) with Aadhaar and bank passbook details.',
      'Authenticate Aadhaar and register age, landholding, and nominee particulars.',
      'Make the first monthly cash/auto-debit contribution to receive your Kisan Pension Account Card immediately.',
    ],
    officialUrl: 'https://maandhan.in/',
    logoUrl: '/src/assets/images/schemes/pm-kmy.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: true,
  },
  {
    slug: 'e-nam',
    name: 'National Agriculture Market (e-NAM)',
    shortName: 'e-NAM',
    governmentLevel: 'Central',
    stateName: 'All India',
    category: 'Agricultural Marketing',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Pan-India electronic trading portal operated by Small Farmers’ Agribusiness Consortium (SFAC) under the Ministry of Agriculture & Farmers Welfare, networking existing APMC mandis into a unified national digital market.',
    objectives: [
      'Ensure transparent price discovery through competitive online e-auction bidding across integrated mandis.',
      'Enable direct digital payment settlement into farmer bank accounts without middlemen deductions.',
      'Promote standardized quality assaying and inter-state agricultural commodity trade.',
    ],
    benefits:
      'Free online farmer registration, scientific lot quality testing at integrated mandis, transparent nationwide competitive bidding, and direct electronic settlement of sale proceeds into registered bank accounts.',
    eligibilitySummary:
      'Farmers, FPOs, licensed traders, and commission agents selling or procuring agricultural produce at e-NAM integrated mandis across India.',
    eligibilityRules: {
      states: ['All India'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Large (> 10 ha)'],
      department: 'Small Farmers’ Agribusiness Consortium (SFAC), MoA&FW',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/schemes/e-nam',
      notes: [
        'Farmer registration on enam.gov.in is completely free of cost.',
        'Bank account IFSC and mobile OTP verification enable direct online sale settlement.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card or Government Photo Identity Proof',
      'Active Bank Account Passbook with IFSC',
      'Active Mobile Number & Email / Address Proof',
      'Land Record / Mandi Gate Pass (at time of lot entry)',
    ],
    applicationProcedure: [
      'Visit enam.gov.in/web/ or download the e-NAM Mobile App and choose "Registration Type: Farmer".',
      'Enter your state, home APMC mandi, personal KYC details, and bank account number for direct payments.',
      'Bring your graded produce to an e-NAM mandi gate for lot assaying, online bidding, and direct DBT payout.',
    ],
    officialUrl: 'https://enam.gov.in/web/',
    logoUrl: '/src/assets/images/schemes/e-nam.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: true,
  },
  {
    slug: 'pkvy',
    name: 'Paramparagat Krishi Vikas Yojana (PKVY)',
    shortName: 'PKVY',
    governmentLevel: 'Central',
    stateName: 'All India',
    category: 'Organic & Natural Farming',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
    overview:
      'Centrally Sponsored cluster-based organic farming programme under the National Mission for Sustainable Agriculture (NMSA), promoting chemical-free cultivation through Participatory Guarantee System (PGS-India) certification.',
    objectives: [
      'Develop commercial organic farming clusters of minimum 20 hectares with farmer groups.',
      'Reduce dependence on synthetic fertilizers and pesticides through botanical & bio-input preparation.',
      'Provide free PGS-India certification, packaging, and organic branding market linkages.',
    ],
    benefits:
      'Financial assistance of ₹31,500 per hectare over three years under revised guidelines, including ₹15,000/ha directly to farmers via DBT for on-farm and off-farm organic inputs, plus PGS certification and market support.',
    eligibilitySummary:
      'Farmers across India cultivating up to 2 hectares per beneficiary joining a cluster group (minimum 20 ha / 20+ farmers) verified by State Agriculture Departments.',
    eligibilityRules: {
      states: ['All India'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
      farmingTypes: ['Organic', 'Mixed (Organic & Modern)', 'Traditional / Rainfed'],
      department: 'Department of Agriculture & Farmers Welfare (NMSA / INM Division)',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/schemes/pkvy',
      notes: [
        'Cluster formation is facilitated via State Agriculture Departments and Regional Councils.',
        'At least 30% budget allocation is prioritized for women farmers and smallholders.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card',
      'Agricultural Land Holding Extract',
      'Cluster / Farmer Group Undertaking to Adopt Organic Practices',
      'Aadhaar-linked Bank Account Details',
    ],
    applicationProcedure: [
      'Contact your District Agriculture Officer / Block office or review cluster updates on pgsindia-ncof.gov.in.',
      'Form or join a 20-hectare organic cluster and complete farmer enrollment through the Regional Council.',
      'Adopt PGS-India organic standards and receive seasonal DBT input incentives over three years.',
    ],
    officialUrl: 'https://pgsindia-ncof.gov.in/',
    logoUrl: '/src/assets/images/schemes/pkvy.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'midh',
    name: 'Mission for Integrated Development of Horticulture (MIDH)',
    shortName: 'MIDH',
    governmentLevel: 'Central',
    stateName: 'All India',
    category: 'Horticulture & Inputs',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Centrally Sponsored holistic horticulture mission supporting high-density fruit orchards, vegetable & spice cultivation, protected polyhouses, shade-nets, cold storages, and post-harvest packhouses.',
    objectives: [
      'Expand area under quality perennial fruits, spices, flowers, and plantation crops.',
      'Promote climate-controlled protected cultivation (polyhouses, shade-nets, plastic mulching).',
      'Reduce post-harvest spoilage through on-farm packhouses, ripening chambers, and cold-chain storage.',
    ],
    benefits:
      'Credit-linked and back-ended capital subsidies ranging from 35% to 50% (up to 55%–85% in NE/Hill states where applicable) for orchard establishment, polyhouses, shade-nets, plastic mulching, and cold storage units.',
    eligibilitySummary:
      'Individual farmers, farmer cooperatives, FPOs, SHGs, and agri-entrepreneurs implementing horticulture projects through State Horticulture Missions.',
    eligibilityRules: {
      states: ['All India'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Large (> 10 ha)'],
      minLandAcres: 0.25,
      department: 'Horticulture Division, MoA&FW (via State Horticulture Missions)',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/schemes/midh',
      notes: [
        'Sub-missions include National Horticulture Mission (NHM), HMNEH (NE & Himalayas), and National Horticulture Board (NHB).',
        'Farmers apply online through their respective State Horticulture Portal.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Farmer Registration ID',
      'Land Record (RTC / Khatauni / 7-12)',
      'Detailed Horticulture Project Report / Estimate',
      'Bank Passbook & Sanction Letter (for credit-linked components)',
    ],
    applicationProcedure: [
      'Visit midh.gov.in for cost norms and identify your State Horticulture Mission portal.',
      'Submit an online/offline application for orchard planting, polyhouse, or packhouse subsidy.',
      'Subsidy is credited after field inspection and geo-tagged physical verification.',
    ],
    officialUrl: 'https://midh.gov.in/',
    logoUrl: '/src/assets/images/schemes/midh.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'smam',
    name: 'Sub-Mission on Agricultural Mechanization (SMAM)',
    shortName: 'SMAM',
    governmentLevel: 'Central',
    stateName: 'All India',
    category: 'Farm Mechanization',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Central farm mechanization scheme enabling small and marginal farmers, rural entrepreneurs, and Custom Hiring Centres (CHCs) to purchase modern tractors, power tillers, harvesters, and precision drones.',
    objectives: [
      'Increase farm power availability especially for small and marginal holdings and difficult hill terrains.',
      'Establish Custom Hiring Centres (CHCs) and Hi-Tech Hubs so farmers can rent costly machinery affordably.',
      'Support agricultural drone procurement and demonstrations for efficient spraying.',
    ],
    benefits:
      'Direct machinery subsidy of 40% to 50% for individual farmers (50% for SC/ST/Small/Marginal/Women/NE farmers) and up to 40%–80% capital grants for establishing Custom Hiring Centres & Farm Machinery Banks.',
    eligibilitySummary:
      'Individual farmers, FPOs, cooperatives, SHGs, and rural entrepreneurs across India owning agricultural land or setting up Custom Hiring Centres.',
    eligibilityRules: {
      states: ['All India'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Large (> 10 ha)'],
      department: 'Mechanization & Technology Division, MoA&FW',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/schemes/smam',
      notes: [
        'One individual farmer can avail subsidy on specific equipment categories as per state frequency limits.',
        'Equipment must be purchased from tested manufacturers approved on the SMAM portal.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card',
      'Land Record (RoR / Khatauni)',
      'Bank Account Passbook & Caste Certificate (if SC/ST)',
      'Quotation from Authorized / Approved Machinery Dealer',
    ],
    applicationProcedure: [
      'Visit agrimachinery.nic.in (DBT in Agriculture Mechanization) and register under "Farmer Registration".',
      'Select your State, District, and desired machinery implement or Custom Hiring Centre scheme.',
      'Upload land/KYC documents; collect machine post sanction for DBT subsidy release.',
    ],
    officialUrl: 'https://agrimachinery.nic.in/',
    logoUrl: '/src/assets/images/schemes/smam.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: true,
  },
  {
    slug: 'pmmsy',
    name: 'Pradhan Mantri Matsya Sampada Yojana (PMMSY)',
    shortName: 'PMMSY',
    governmentLevel: 'Central',
    stateName: 'All India',
    category: 'Dairy, Livestock & Fisheries',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
    overview:
      'Flagship Blue Revolution scheme by the Department of Fisheries, Government of India, providing infrastructure and production subsidies for freshwater ponds, Biofloc, RAS aquaculture, cold chains, and fisher welfare.',
    objectives: [
      'Enhance fish production, aquaculture productivity, and fisherfolk household incomes nationwide.',
      'Support modern Biofloc systems, Recirculatory Aquaculture Systems (RAS), hatcheries, and pond excavation.',
      'Build insulated transport, ice plants, fish kiosks, and safety kits for marine & inland fishers.',
    ],
    benefits:
      'Government subsidy of 40% of unit project cost for General category beneficiaries and 60% for SC, ST, and Women beneficiaries covering pond construction, Biofloc/RAS units, hatcheries, cages, and fish transport vehicles.',
    eligibilitySummary:
      'Fishers, fish farmers, fish workers, Self-Help Groups, Joint Liability Groups, Fisheries Cooperatives, and Fish Farmer Producer Organizations (FFPOs) across India.',
    eligibilityRules: {
      states: ['All India'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Landless / Tenant'],
      department: 'Department of Fisheries, Ministry of Fisheries, Animal Husbandry & Dairying',
      status: 'Active',
      referenceUrl: 'https://pmmsy.dof.gov.in/',
      notes: [
        'Women, SC, and ST beneficiaries receive higher 60% subsidy assistance.',
        'Projects require submission of a Self-Contained Project Proposal (DPR) to the District Fisheries Office.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Caste Certificate (for 60% SC/ST slab)',
      'Pond / Land Ownership Document or Registered Lease Agreement',
      'Detailed Project Report (DPR) & Cost Estimate',
      'Bank Passbook & Cooperative / FFPO Certificate (if group)',
    ],
    applicationProcedure: [
      'Visit dof.gov.in / pmmsy.dof.gov.in or contact your District Fisheries Officer.',
      'Prepare and submit the aquaculture/fishery project proposal under the State Annual Action Plan.',
      'Execute approved infrastructure after work order issue and receive subsidy through DBT.',
    ],
    officialUrl: 'https://www.dof.gov.in/',
    logoUrl: '/src/assets/images/schemes/pmmsy.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'national-livestock-mission',
    name: 'National Livestock Mission (NLM) Entrepreneurship Scheme',
    shortName: 'National Livestock Mission',
    governmentLevel: 'Central',
    stateName: 'All India',
    category: 'Dairy, Livestock & Fisheries',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
    overview:
      'Central entrepreneurship and breed-improvement scheme under the Department of Animal Husbandry & Dairying (DAHD) providing 50% capital subsidies for poultry hatcheries, goat/sheep breeding farms, piggery, and silage/fodder enterprises.',
    objectives: [
      'Promote rural self-employment in commercial poultry, goat/sheep farming, and piggery.',
      'Increase availability of quality fodder, haylage, and silage blocks across deficit regions.',
      'Encourage breed conservation and technology-led livestock farming.',
    ],
    benefits:
      'Direct 50% back-ended capital subsidy up to ₹50 lakh (depending on component: e.g., up to ₹25 lakh for rural poultry, ₹50 lakh for sheep/goat farm of 500 females, ₹30 lakh for piggery, and ₹50 lakh for fodder/silage units).',
    eligibilitySummary:
      'Individuals, Farmer Producer Organizations (FPOs), Self-Help Groups (SHGs), Joint Liability Groups (JLGs), and Section-8 companies applying with own or leased project land.',
    eligibilityRules: {
      states: ['All India'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Landless / Tenant'],
      department: 'Department of Animal Husbandry & Dairying (DAHD)',
      status: 'Active',
      referenceUrl: 'https://nlm.udyamimitra.in/',
      notes: [
        'Subsidy is released in two equal installments (after bank loan sanction & post project completion).',
        'Farmers with leased land and bank-financed DPRs are also eligible.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & PAN Card',
      'Land Ownership or Registered Lease Agreement (min. 5 years)',
      'Detailed Project Report (DPR) with Bank Appraisal',
      'Livestock Training Certificate & Bank Account Details',
    ],
    applicationProcedure: [
      'Visit dahd.gov.in or nlm.udyamimitra.in and apply online through the Udyami Mitra portal.',
      'Upload your DPR, land/lease documents, and select a Scheduled Bank for loan appraisal.',
      'Following State Implementing Agency (SIA) approval and project setup, the 50% subsidy is credited.',
    ],
    officialUrl: 'https://www.dahd.gov.in/',
    logoUrl: '/src/assets/images/schemes/national-livestock-mission.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'agri-infra-fund',
    name: 'Agriculture Infrastructure Fund (AIF)',
    shortName: 'Agri Infra Fund (AIF)',
    governmentLevel: 'Central',
    stateName: 'All India',
    category: 'Agricultural Credit',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Central Sector ₹1 lakh crore medium-to-long term debt financing facility offering interest subvention and credit guarantee coverage for post-harvest storage, cold chains, grading units, primary processing, and smart farming assets.',
    objectives: [
      'Bridge rural post-harvest infrastructure gaps including warehouses, silos, cold storages, and sorting units.',
      'Lower project borrowing costs through 3% interest subvention on term loans up to ₹2 crore.',
      'Extend CGTMSE collateral-free credit guarantee coverage for eligible small agri-entrepreneurs and FPOs.',
    ],
    benefits:
      '3% per annum interest subvention on term loans up to ₹2 crore for a maximum period of 7 years, plus CGTMSE credit guarantee fee reimbursement for eligible borrowers setting up post-harvest infrastructure.',
    eligibilitySummary:
      'Farmers, Primary Agricultural Credit Societies (PACS), FPOs, SHGs, Joint Liability Groups, Agri-entrepreneurs, Startups, and State Agencies establishing eligible post-harvest assets.',
    eligibilityRules: {
      states: ['All India'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Large (> 10 ha)'],
      department: 'Department of Agriculture & Farmers Welfare (MoA&FW)',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/schemes/aif',
      notes: [
        'One entity may avail benefits for up to 25 eligible infrastructure projects across different LGD codes.',
        'Covers warehouses, cold storage, ripening chambers, custom hiring equipment, and compressed biogas.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & PAN / Registration Certificate (FPO/PACS)',
      'Detailed Project Report (DPR) for Post-Harvest Infrastructure',
      'Land Title / Lease Proof & KYC Documents',
      'Lending Bank Term Loan Application',
    ],
    applicationProcedure: [
      'Register on agriinfra.dac.gov.in and submit an online AIF project application along with DPR.',
      'Select your preferred commercial/cooperative/RRB bank branch for project appraisal and loan sanction.',
      'Once loan is disbursed, the 3% interest subvention is credited automatically into the loan account.',
    ],
    officialUrl: 'https://agriinfra.dac.gov.in/',
    logoUrl: '/src/assets/images/schemes/agri-infra-fund.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'nmnf',
    name: 'National Mission on Natural Farming (NMNF)',
    shortName: 'Natural Farming (NMNF)',
    governmentLevel: 'Central',
    stateName: 'All India',
    category: 'Organic & Natural Farming',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
    overview:
      'Standalone Centrally Sponsored mission launched by the Government of India promoting chemical-free, livestock-integrated natural farming (Beejamrit, Jeevamrit, Neemastra) with dedicated Bio-input Resource Centres (BRCs).',
    objectives: [
      'Transition farmers nationwide to zero-chemical, low-cost, climate-resilient natural farming.',
      'Establish 10,000 Bio-input Resource Centres (BRCs) and Krishi Sakhis / Community Resource Persons.',
      'Build a national natural farming certification mark for premium market recognition.',
    ],
    benefits:
      'Financial incentive of ₹4,000 per acre per year for two years (up to 1 acre per beneficiary farmer) directly to adopt natural farming, free training by Krishi Sakhis, and subsidized local natural input access via BRCs.',
    eligibilitySummary:
      'Willing farmers across notified natural farming Gram Panchayats and clusters who commit to chemical-free natural farming practices.',
    eligibilityRules: {
      states: ['All India'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
      farmingTypes: ['Organic', 'Traditional / Rainfed', 'Mixed (Organic & Modern)'],
      department: 'Department of Agriculture & Farmers Welfare (MoA&FW)',
      status: 'Active',
      referenceUrl: 'https://naturalfarming.dac.gov.in/',
      notes: [
        'Each selected cluster typically covers 125 willing farmers across ~50 hectares.',
        'Training and monitoring are supported by local KVKs and Krishi Sakhis.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card',
      'Land Holding Record / Cultivation Certificate',
      'Natural Farming Willingness Declaration',
      'Aadhaar-seeded Bank Passbook',
    ],
    applicationProcedure: [
      'Visit naturalfarming.dac.gov.in or contact your Gram Panchayat / Block Agriculture Office / KVK.',
      'Enroll in the local natural farming cluster through your appointed Krishi Sakhi / CRP.',
      'Undergo practical training in Jeevamrit/Beejamrit preparation and receive seasonal DBT support.',
    ],
    officialUrl: 'https://naturalfarming.dac.gov.in/',
    logoUrl: '/src/assets/images/schemes/nmnf.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'nmeo-op',
    name: 'National Mission on Edible Oils – Oil Palm (NMEO-OP)',
    shortName: 'NMEO-OP Oil Palm',
    governmentLevel: 'Central',
    stateName: 'All India',
    category: 'Crop Diversification',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Centrally Sponsored mission accelerating domestic edible oil self-reliance through area expansion of Oil Palm, planting material subsidies, gestation-period maintenance assistance, and viability-price assurance.',
    objectives: [
      'Expand Oil Palm plantations especially across North-Eastern states, Andhra Pradesh, Telangana, and coastal belts.',
      'Assure farmers remunerative Fresh Fruit Bunch (FFB) prices linked to Viability Price guarantees.',
      'Support intercropping and maintenance inputs during the initial 4-year non-bearing gestation period.',
    ],
    benefits:
      'Planting material subsidy of ₹29,000 per hectare (for both indigenous & imported seedlings), ₹5,250/ha/year for 4-year maintenance & intercropping, plus borewell/drip, harvesting tools, and Viability Price deficit protection.',
    eligibilitySummary:
      'Farmers in identified Oil Palm potential districts across India holding cultivable land suitable for irrigated Oil Palm plantation.',
    eligibilityRules: {
      states: ['All India'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Large (> 10 ha)'],
      minLandAcres: 0.25,
      department: 'Oilseeds Division, Department of Agriculture & Farmers Welfare (MoA&FW)',
      status: 'Active',
      referenceUrl: 'https://nmeo.dac.gov.in/',
      notes: [
        'Special enhanced Central-State sharing (90:10) and seedling nursery incentives apply in North-Eastern states and Andaman & Nicobar.',
        'Registered farmers receive Viability Price protection if global Crude Palm Oil prices dip.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card',
      'Agricultural Land Record & Water Source Proof',
      'State Horticulture / Oil Palm Registration Consent',
      'Bank Account Passbook (DBT Linked)',
    ],
    applicationProcedure: [
      'Visit nmeo.dac.gov.in or contact your District Horticulture / Agriculture Officer in Oil Palm districts.',
      'Register your farm plot with an empaneled Oil Palm processor/nursery allocated to your zone.',
      'Plant verified seedlings and submit geo-tagged inspection proofs for multi-year DBT input subsidies.',
    ],
    officialUrl: 'https://nmeo.dac.gov.in/',
    logoUrl: '/src/assets/images/schemes/nmeo-op.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
];
