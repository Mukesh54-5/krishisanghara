import type { SeedScheme } from './seedData.ts';

export const EXTRA_STATE_SCHEMES_PART2: SeedScheme[] = [
  // 15. MANIPUR (2 new)
  {
    slug: 'manipur-moma-organic-value-chain',
    name: 'Manipur Organic Mission Agency (MOMA) Horticulture & Spice Value Chain',
    shortName: 'Manipur MOMA Organic',
    governmentLevel: 'State',
    stateName: 'Manipur',
    category: 'Horticulture & Inputs',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
    overview:
      'State organic horticulture and value-chain mission implemented by the Department of Horticulture & Soil Conservation through MOMA, supporting Manipur growers of Chakhao black rice, Tamenglong orange, pineapple, Hathei chilli, and ginger.',
    objectives: [
      'Certify high-value hill & valley horticulture produce as 100% organic under MOVCD-NER.',
      'Provide subsidized planting material, organic manures, packhouses, and solar dryers to Farmer Producer Companies.',
      'Enable GI-tagged premium export and domestic retail branding for Manipur’s specialty crops.',
    ],
    benefits:
      'Free certified organic certification (3 years), subsidized organic input & planting support (up to ₹37,500/ha cluster value), 50%–75% post-harvest packhouse/processing infrastructure grants, and FPC direct marketing support.',
    eligibilitySummary:
      'Farmers, Self-Help Groups, and Farmer Producer Companies (FPCs) across hill and valley districts of Manipur cultivating certified organic fruits, spices, or indigenous rice.',
    eligibilityRules: {
      states: ['Manipur'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
      farmingTypes: ['Organic', 'Mixed (Organic & Modern)'],
      department: 'Department of Horticulture & Soil Conservation (MOMA), Manipur',
      status: 'Active',
      referenceUrl: 'https://momamanipur.mn.gov.in/',
      notes: [
        'Priority commodities include pineapple, Tamenglong orange, Hathei chilli, ginger, turmeric, and Kachai lemon.',
        'Farmers enroll through cluster FPCs mobilized by District Horticulture Officers.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Manipur Domicile Proof',
      'Land Cultivation / Village Authority Land Certificate',
      'FPC / Farmer Cluster Enrollment Form',
      'Bank Passbook & Photograph',
    ],
    applicationProcedure: [
      'Visit horticulture.mn.gov.in or your District Horticulture & Soil Conservation Office.',
      'Join an active MOMA Organic Cluster / FPC for your block commodity.',
      'Receive organic certification registration, quality inputs, and value-chain support post departmental approval.',
    ],
    officialUrl: 'https://horticulture.mn.gov.in/',
    logoUrl: '/src/assets/images/schemes/manipur-moma-organic-value-chain.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'manipur-cm-farmer-livelihood-support',
    name: 'Manipur Chief Minister’s Farmer Livelihood Support Scheme (CMFLSS)',
    shortName: 'Manipur CMFLSS',
    governmentLevel: 'State',
    stateName: 'Manipur',
    category: 'Crop Relief & Inputs',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Landless / Tenant'],
    overview:
      'Direct input and crop-stabilization relief programme by the Department of Agriculture, Government of Manipur, providing subsidized HYV seeds, irrigation assistance, and financial support to farmers affected by weather anomalies or disruptions.',
    objectives: [
      'Protect paddy, maize, mustard, and vegetable cultivation seasons in valley and hill blocks.',
      'Provide emergency agricultural input kits, diesel pump assistance, and soil preparation support.',
      'Prevent fallow abandonment of fertile agricultural lands across sensitive districts.',
    ],
    benefits:
      'Free/subsidized seasonal HYV paddy, pulse, and oilseed minikits, subsidized custom hiring tractor hours, and direct input financial assistance distributed through District Agriculture Offices.',
    eligibilitySummary:
      'Bonafide cultivating farmers and tenant cultivators in Manipur verified by Village Authority / Revenue Circles and District Agriculture Officers.',
    eligibilityRules: {
      states: ['Manipur'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
      department: 'Department of Agriculture, Government of Manipur',
      status: 'Active',
      referenceUrl: 'https://nitiforstates.gov.in/',
      notes: [
        'Prioritizes smallholders and conflict/calamity-affected farming families resuming seasonal cropping.',
        'Beneficiary lists are verified jointly by District Commissioners and Agriculture Officers.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Residence Proof',
      'Patta / Agricultural Land Cultivation Certificate',
      'Bank Account Passbook Details',
      'Village Headman / Panchayat Recommendation',
    ],
    applicationProcedure: [
      'Monitor circulars on agrimanipur.mn.gov.in or contact your District Agriculture Officer (DAO).',
      'Submit Aadhaar, land cultivation proof, and bank passbook during seasonal Kharif/Rabi input drives.',
      'Collect verified seed/input kits or receive direct bank assistance post district verification.',
    ],
    officialUrl: 'https://agrimanipur.mn.gov.in/',
    logoUrl: '/src/assets/images/schemes/manipur-cm-farmer-livelihood-support.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 16. MEGHALAYA (2 new)
  {
    slug: 'meghalaya-state-aquaculture-mission',
    name: 'Meghalaya State Aquaculture Mission (MSAM 2.0)',
    shortName: 'Meghalaya MSAM 2.0',
    governmentLevel: 'State',
    stateName: 'Meghalaya',
    category: 'Dairy, Livestock & Fisheries',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
    overview:
      'Flagship state fisheries mission by the Department of Fisheries, Government of Meghalaya, supporting individual fish farmers, community ponds, and SHGs with 60%–75% capital subsidies for new fish ponds, hatcheries, and ornamental fisheries.',
    objectives: [
      'Achieve state self-sufficiency in freshwater carp, trout, and indigenous fish production.',
      'Create community fish sanctuaries and eco-friendly aquaculture ponds across Khasi, Jaintia, and Garo Hills.',
      'Improve rural farm income and protein nutrition through year-round pond stocking.',
    ],
    benefits:
      'Capital subsidy of 60%–75% on construction of individual fish ponds (unit area 0.05 to 1.0 ha), fish feed mills, eco-hatcheries, and Biofloc tanks, plus free fingerling & training support via District Fishery Offices.',
    eligibilitySummary:
      'Resident farmers, Self-Help Groups, and Fisheries Cooperative Societies in Meghalaya owning suitable low-lying water-retaining land with perennial spring/stream access.',
    eligibilityRules: {
      states: ['Meghalaya'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
      department: 'Department of Fisheries, Government of Meghalaya',
      status: 'Active',
      referenceUrl: 'https://meghalaya.gov.in/sites/default/files/documents/Aquaculture_Missions.pdf',
      applicationPortalAvailable: false,
      notes: [
        'Site slope, soil clay retention, and perennial water availability are inspected by Fishery Officers prior to sanction.',
        'Covers carp polyculture, trout units (higher altitudes), and composite fish farming.',
        'No online application portal exists for MSAM 2.0; physical application forms are obtained from and submitted through District Fishery Offices.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card / EPIC Voter ID & ST Certificate',
      'Land Holding Certificate / Headman Nokma NOC for Pond Site',
      'Bank Account Passbook & Two Photographs',
      'Fisheries Officer Technical Feasibility Report',
    ],
    applicationProcedure: [
      'Official Application Portal Currently Unavailable online; review official scheme details at fisheries.meghalaya.gov.in and collect/submit physical forms at your District Fishery Officer / Block Office.',
      'Submit the MSAM pond/hatchery application along with land NOC and bank details.',
      'Excavate/construct the pond post technical sanction to receive phased subsidy transfers.',
    ],
    officialUrl: 'https://fisheries.meghalaya.gov.in/',
    logoUrl: '/src/assets/images/schemes/meghalaya-state-aquaculture-mission.png',
    lastVerifiedDate: '2026-12-10',
    isPopular: false,
  },
  {
    slug: 'meghalaya-piggery-milk-mission',
    name: 'Meghalaya Piggery & Milk Mission (Livestock Entrepreneurship Support)',
    shortName: 'Piggery & Milk ML',
    governmentLevel: 'State',
    stateName: 'Meghalaya',
    category: 'Dairy, Livestock & Fisheries',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Landless / Tenant'],
    overview:
      'Cooperative-led livestock development programme by the Department of Animal Husbandry & Veterinary, Government of Meghalaya (integrated with CM-ELEVATE & M-LEADS), supporting pig breeding farms, dairy cattle cooperatives, and veterinary outreach.',
    objectives: [
      'Eliminate dependence on imported pork and dairy milk by scaling improved piggery and dairy units locally.',
      'Offer cooperative interest-free loans and capital subsidies of 35%–75% for livestock sheds and breeding stock.',
      'Strengthen state veterinary mobile dispensaries and artificial insemination services.',
    ],
    benefits:
      'Capital subsidy of 35% to 75% (higher cooperative/SHG & CM-ELEVATE tiers) on commercial 4+1 / 10+1 pig breeding units, 2-to-5 dairy cow units, poultry farms, and zero-interest cooperative working capital via Meghalaya Rural Bank / MCAB.',
    eligibilitySummary:
      'Resident farmers, cooperative societies, youth entrepreneurs, and rural SHGs in Meghalaya with shed space and livestock rearing experience.',
    eligibilityRules: {
      states: ['Meghalaya'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
      department: 'Dept. of Animal Husbandry & Veterinary, Government of Meghalaya',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/',
      notes: [
        'Individual youth ventures and cooperative piggery societies both qualify through Block Veterinary & CM-ELEVATE portals.',
        'Vaccination and piglet breed quality are monitored by District Veterinary Officers.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card / EPIC Voter ID of Meghalaya',
      'Shed Land Proof / Village Headman NOC',
      'Cooperative Society Registration (if applying as society/SHG)',
      'Bank Passbook & Livestock Project Proposal',
    ],
    applicationProcedure: [
      'Visit meghalaya.gov.in (or CM-ELEVATE / District Veterinary Office) to check active livestock calls.',
      'Submit project plan, land NOC, and cooperative KYC details for block/district appraisal.',
      'After sanction and veterinary verification of livestock unit construction, subsidy is credited.',
    ],
    officialUrl: 'https://meghalaya.gov.in/',
    logoUrl: '/src/assets/images/schemes/meghalaya-piggery-milk-mission.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 17. MIZORAM (2 new)
  {
    slug: 'mizoram-cm-rubber-mission',
    name: 'Mizoram Chief Minister’s Rubber Mission',
    shortName: 'Mizoram Rubber Mission',
    governmentLevel: 'State',
    stateName: 'Mizoram',
    category: 'Crop Diversification',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
    overview:
      'State plantation and ecological stabilization programme by the Government of Mizoram in collaboration with the Rubber Board, providing quality rubber budded stumps, technical inputs, and market support to transition shifting cultivators into permanent plantation income.',
    objectives: [
      'Convert jhum fallows into sustainable long-term natural rubber estates across suitable low-elevation belts.',
      'Provide high-yielding clone saplings (RRIM 600 / RRII 105), fertilizers, and tapping training.',
      'Build rubber sheet smoke houses and group processing centres for premium latex prices.',
    ],
    benefits:
      'Subsidized quality rubber clones, planting and maintenance input support over gestation years, 50%–75% subsidy on rubber rollers/smoke houses, and direct Rubber Board technical extension assistance.',
    eligibilitySummary:
      'Permanent resident farmers and Village Council-verified land pass (LSC / Periodic Patta) holders in Mizoram below 600m elevation suitable for rubber cultivation.',
    eligibilityRules: {
      states: ['Mizoram'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
      minLandAcres: 0.5,
      department: 'Department of Land Resources, Soil & Water Conservation, Mizoram',
      status: 'Active',
      referenceUrl: 'https://agri.mizoram.gov.in/',
      notes: [
        'Elevation and soil suitability checks are conducted jointly with Rubber Board Field Officers.',
        'Intercropping with pineapple, ginger, or turmeric is encouraged during the initial 5 years.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Residential Certificate (Mizoram)',
      'Land Settlement Certificate (LSC) / Periodic Patta / Village Pass',
      'Bank Account Passbook & Two Photographs',
      'Village Council Endorsement',
    ],
    applicationProcedure: [
      'Contact the District Soil & Water Conservation Office / Rubber Board regional unit or check mizoram.gov.in.',
      'Submit plantation land pass details for elevation and plot suitability inspection.',
      'Collect verified rubber stumps and seasonal gestation grants upon contour terracing verification.',
    ],
    officialUrl: 'https://mizoram.gov.in/',
    logoUrl: '/src/assets/images/schemes/mizoram-cm-rubber-mission.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'mizoram-focus-upland-farming',
    name: 'Mizoram FOCUS (Fostering Climate Resilient Upland Farming Systems)',
    shortName: 'Mizoram FOCUS',
    governmentLevel: 'State',
    stateName: 'Mizoram',
    category: 'Organic & Natural Farming',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
    overview:
      'IFAD-assisted state agricultural resilience mission implemented by the Department of Agriculture, Government of Mizoram (with SCRAM), supporting jhum improvement, settled terrace cultivation, Mizo chilli/turmeric FIGs, piggery, and water harvesting structures.',
    objectives: [
      'Improve jhum cultivation sustainability and transition farmers to settled terraced & horticulture systems.',
      'Strengthen Farmer Interest Groups (FIGs) with access to quality seeds, micro-water tanks, and farm tracks.',
      'Build market-oriented value chains for Mizo Bird’s Eye Chilli, ginger, turmeric, and local pork.',
    ],
    benefits:
      'Matching grants & full input kits for terrace development, jhum agroforestry, community water harvesting tanks, piggery/poultry breeding support, and Farm Access Tracks via village Farmer Interest Groups (FIGs).',
    eligibilitySummary:
      'Farming households across FOCUS-covered districts of Mizoram joining village-level Farmer Interest Groups (FIGs) practicing upland, jhum, or terrace farming.',
    eligibilityRules: {
      states: ['Mizoram'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
      department: 'Department of Agriculture (FOCUS-SCRAM), Government of Mizoram',
      status: 'Active',
      referenceUrl: 'https://agri.mizoram.gov.in/',
      notes: [
        'Covers upland paddy, Bird’s Eye Chilli, turmeric, cardamom, piggery, and drip irrigation terraces.',
        'Implementation operates directly through Village Council and District Project Management Units.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Voter ID (Mizoram)',
      'Farmer Interest Group (FIG) Membership Enrollment',
      'Village Council Land Allocation / Farming Confirmation',
      'Bank Account Passbook Details',
    ],
    applicationProcedure: [
      'Visit agriculturemizoram.nic.in or contact your village Community Resource Person / District Agriculture Officer.',
      'Join your village FIG and select annual livelihood activities under the Village Development Plan.',
      'Receive input kits, water-storage tanks, or livestock units post FIG approval.',
    ],
    officialUrl: 'https://agriculturemizoram.nic.in/',
    logoUrl: '/src/assets/images/schemes/mizoram-focus-upland-farming.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 18. NAGALAND (2 new)
  {
    slug: 'nagaland-cmmfi-agri-credit',
    name: 'Nagaland Chief Minister’s Micro Finance Initiative (CMMFI – Agri & Allied Credit)',
    shortName: 'Nagaland CMMFI',
    governmentLevel: 'State',
    stateName: 'Nagaland',
    category: 'Agricultural Credit',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
    overview:
      'Credit-linked subsidy and interest-subvention programme by the Government of Nagaland facilitating affordable term loans for farmers, FPOs, and rural entrepreneurs in piggery, fishery, cold storage, horticulture orchards, and farm mechanization.',
    objectives: [
      'Overcome collateral barriers in hilly regions by providing State credit guarantees and capital subsidies.',
      'Offer 30% back-ended capital subsidy plus 4%–8% interest subvention on bank-financed agri-allied projects.',
      'Accelerate commercial livestock, cold-chain storage, and agro-processing units across all 16 districts.',
    ],
    benefits:
      'Back-ended State Capital Subsidy of 30% (up to ₹2.50 lakh for individual projects up to ₹10 lakh, and higher ceilings for FPOs/SHGs) combined with 4% interest subvention on timely repayment of bank term loans.',
    eligibilitySummary:
      'Indigenous inhabitants / resident farmers, FPOs, Cooperative Societies, and SHGs in Nagaland aged 18+ with zero bank loan default history.',
    eligibilityRules: {
      states: ['Nagaland'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Landless / Tenant'],
      department: 'Planning & Transformation Dept. / Investment Authority, Nagaland',
      status: 'Active',
      referenceUrl: 'https://agriculture.nagaland.gov.in/',
      notes: [
        'Permissible sectors include piggery, dairy, fishery, horticulture, agricultural tools, cold storage, and food processing.',
        'At least 10% beneficiary margin contribution is required; bank loan covers 60% alongside 30% subsidy.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Nagaland Indigenous Inhabitant / PRC Certificate',
      'Detailed Project Report (DPR) for Agri / Allied Unit',
      'Land / Lease Availability Document & Bank No-Dues Certificate',
      'Active Bank Passbook & Passport Photograph',
    ],
    applicationProcedure: [
      'Visit credit.nagaland.gov.in and complete online CMMFI registration with Aadhaar and project details.',
      'Submit physical project file to your selected bank branch / District Level Implementation Committee (DLIC).',
      'Upon DLIC approval and bank disbursement, the 30% State subsidy is released into the loan subsidy reserve.',
    ],
    officialUrl: 'https://credit.nagaland.gov.in/',
    logoUrl: '/src/assets/images/schemes/nagaland-cmmfi-agri-credit.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'nagaland-focus-upland-farming',
    name: 'Nagaland FOCUS (Fostering Climate Resilient Upland Farming Systems) Project',
    shortName: 'Nagaland FOCUS',
    governmentLevel: 'State',
    stateName: 'Nagaland',
    category: 'Crop Diversification',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
    overview:
      'IFAD-supported climate-resilient agriculture project by the Department of Agriculture, Government of Nagaland, upgrading alder-based jhum farming, settled terrace rice, Naga King Chilli/cardamom cultivation, backyard piggery, and village farm roads.',
    objectives: [
      'Increase climate resilience and shorten unproductive fallow degradation in upland jhum plots.',
      'Construct permanent terrace irrigation channels, community seed banks, and post-harvest collection sheds.',
      'Empower 1.3+ lakh farming households across Kohima, Mokokchung, Wokha, Zunheboto, Mon, Phek, Kiphire, and Longleng.',
    ],
    benefits:
      'Direct community & household grants for settled terrace reclamation, alder plantation agroforestry, Naga chilli/ginger/cardamom kits, backyard piggery/poultry units, and agricultural link roads via Village Farmer Producer Groups.',
    eligibilitySummary:
      'Resident upland farming households across participating villages and Farmer Producer Organizations (FPOs) in Nagaland selected via Village Councils.',
    eligibilityRules: {
      states: ['Nagaland'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
      department: 'Department of Agriculture (FOCUS-IFAD Society), Nagaland',
      status: 'Active',
      referenceUrl: 'https://agriculture.nagaland.gov.in/',
      notes: [
        'Covers both community infrastructure (farm roads, storage) and individual household farming/livestock kits.',
        'Operates closely with Village Development Boards (VDBs) and District Agriculture Offices.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Nagaland Residence Verification',
      'Village Council / VDB Beneficiary List Confirmation',
      'FIG / FPO Membership Card',
      'Bank Account Passbook Copy',
    ],
    applicationProcedure: [
      'Check participating blocks and circulars at focus.nagaland.gov.in or your District Agriculture Office.',
      'Enroll through your Village Council / Farmer Interest Group during annual village action planning.',
      'Receive approved terrace irrigation materials, seed kits, or livestock units directly in the cluster.',
    ],
    officialUrl: 'https://focus.nagaland.gov.in/',
    logoUrl: '/src/assets/images/schemes/nagaland-focus-upland-farming.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 19. ODISHA (2 new)
  {
    slug: 'odisha-samrudha-krushaka-yojana',
    name: 'Odisha Samrudha Krushaka Yojana (₹3,100/Qtl Paddy Support)',
    shortName: 'Samrudha Krushaka OD',
    governmentLevel: 'State',
    stateName: 'Odisha',
    category: 'Agricultural Marketing',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Landless / Tenant'],
    overview:
      'Flagship paddy procurement and input assistance scheme by the Government of Odisha guaranteeing ₹3,100 per quintal (Central MSP + ₹800/quintal State input assistance) directly to registered paddy cultivators selling at PACS mandis.',
    objectives: [
      'Ensure remunerative ₹3,100 per quintal realization for Odisha paddy farmers over and above standard MSP.',
      'Eliminate distress sales to middlemen through transparent PACS / LAMPCS paddy procurement.',
      'Transfer MSP plus ₹800/quintal input assistance within 48 hours via DBT.',
    ],
    benefits:
      'Total guaranteed return of ₹3,100 per quintal of FAQ-grade paddy sold at authorized PACS mandis (comprising Central MSP + ₹800 per quintal State Input Assistance), transferred directly into Aadhaar-seeded bank accounts.',
    eligibilitySummary:
      'Registered resident paddy farmers and verified sharecroppers (Bhagachasi) in Odisha enrolled on P-PAS / Krushak Odisha portal who sell harvested paddy at PACS/WSHG mandis.',
    eligibilityRules: {
      states: ['Odisha'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Landless / Tenant'],
      department: 'Dept. of Agriculture & Farmers’ Empowerment and Food Supplies, Odisha',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/',
      notes: [
        'Sharecroppers (Bhagachasi) must submit landowner consent forms during PACS Kharif/Rabi procurement registration.',
        'Maximum per-acre procurement yield caps follow state district norms.',
      ],
    },
    requiredDocuments: [
      'Krushak Odisha Farmer ID & Aadhaar Card',
      'Land Record (RoR / Patta) or Bhagachasi Consent Declaration',
      'PACS Paddy Procurement Registration & Token Slip',
      'Aadhaar-linked Bank Account Details',
    ],
    applicationProcedure: [
      'Ensure your profile is verified on krushak.odisha.gov.in and renew paddy registration at your local PACS / LAMPCS before Kharif/Rabi procurement.',
      'Receive SMS paddy-sale token, bring FAQ paddy to the designated mandi, and complete biometric Aadhaar verification.',
      'Both MSP and ₹800/quintal Samrudha Krushaka input assistance are credited directly to your bank account.',
    ],
    officialUrl: 'https://krushak.odisha.gov.in/',
    logoUrl: '/src/assets/images/schemes/odisha-samrudha-krushaka-yojana.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: true,
  },
  {
    slug: 'odisha-mukhyamantri-krushi-udyog',
    name: 'Odisha Mukhyamantri Krushi Udyog Yojana (MKUY)',
    shortName: 'Odisha MKUY',
    governmentLevel: 'State',
    stateName: 'Odisha',
    category: 'Dairy, Livestock & Fisheries',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Capital investment subsidy scheme implemented by APICOL (Department of Agriculture & Farmers’ Empowerment, Odisha) empowering farmers and agri-entrepreneurs to set up commercial dairy, poultry, fishery, mushroom, cold-storage, and food-processing units.',
    objectives: [
      'Promote commercial agri-business and modern allied-sector enterprises across rural Odisha.',
      'Offer up to 40%–50% capital investment subsidy capped up to ₹50 lakh–₹1 crore per enterprise.',
      'Digitize enterprise DPR approvals end-to-end through Odisha’s SUGAM portal.',
    ],
    benefits:
      'Back-ended Capital Investment Subsidy of 40% (up to ₹50 lakh) for General male entrepreneurs and 50% (up to ₹50 lakh–₹1 crore depending on category) for Women, SC, ST, and Allied Agriculture Graduates establishing commercial farm enterprises.',
    eligibilitySummary:
      'Resident farmers, educated rural entrepreneurs, FPOs, and partnerships aged 18+ in Odisha with owned or leased project land (minimum 10-year lease) setting up new commercial agri/allied projects.',
    eligibilityRules: {
      states: ['Odisha'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Large (> 10 ha)'],
      department: 'APICOL, Dept. of Agriculture & Farmers’ Empowerment, Odisha',
      status: 'Active',
      referenceUrl: 'https://apicol.nic.in/',
      notes: [
        'Covers 100+ approved enterprise templates including commercial dairy, broiler/layer farms, biofloc fisheries, cashew/dal mills, cold storages, and polyhouses.',
        'Both bank-financed and self-financed enterprises can apply online via SUGAM portal.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & PAN Card',
      'Land Record (RoR / Patta) or Registered 10-Year Lease Deed',
      'Detailed Project Report (DPR) & Caste/Education Certificate',
      'Bank Loan Sanction / Capital Proof & Photograph',
    ],
    applicationProcedure: [
      'Visit sugam.odisha.gov.in (or apicol.nic.in), register as an applicant, and choose "Mukhyamantri Krushi Udyog Yojana".',
      'Upload DPR, land documents, and project blueprint to obtain Go-Ahead approval from District Nodal Officers.',
      'Complete unit construction, pass verification inspection, and receive the 40%–50% DBT subsidy.',
    ],
    officialUrl: 'https://sugam.odisha.gov.in/',
    logoUrl: '/src/assets/images/schemes/odisha-mukhyamantri-krushi-udyog.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 20. PUNJAB (2 new)
  {
    slug: 'punjab-kinnow-horticulture-clusters',
    name: 'Punjab Citrus & Horticulture Packhouse / Crop Cluster Scheme',
    shortName: 'Punjab Horticulture',
    governmentLevel: 'State',
    stateName: 'Punjab',
    category: 'Horticulture & Inputs',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'State horticulture diversification programme implemented by the Department of Horticulture and Punjab Agro Industries Corporation, subsidizing Kinnow/citrus orchards, fruit estates, cold storages, and on-farm packhouses to reduce water-intensive paddy acreage.',
    objectives: [
      'Promote high-value Kinnow, guava, litchi, pear, and vegetable diversification in place of wheat-paddy monoculture.',
      'Subsidize on-farm sorting, waxing, grading packhouses, and cold chambers to double shelf-life.',
      'Support cooperative Citrus Estates and FPOs across Fazilka, Hoshiarpur, Bathinda, and Muktsar.',
    ],
    benefits:
      'Capital subsidy of 40%–50% on fruit orchard establishment (planting materials & drip integration), 50% on small on-farm packhouses (up to ₹2 lakh subsidy on ₹4 lakh unit), and 35%–50% on cold storages and primary processing units.',
    eligibilitySummary:
      'Resident farmers, orchardists, FPOs, and horticulture cooperatives in Punjab holding valid Fard/Jamabandi land records.',
    eligibilityRules: {
      states: ['Punjab'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Large (> 10 ha)'],
      minLandAcres: 0.5,
      department: 'Department of Horticulture & Punjab Agro, Government of Punjab',
      status: 'Active',
      referenceUrl: 'https://horticulture.punjab.gov.in/',
      notes: [
        'Citrus Estate members in Abohar/Hoshiarpur/Badal also access subsidized nursery plants and custom sprayer services.',
        'Packhouse and cold-storage components require District Horticulture Officer technical pre-approval.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Mobile Number',
      'Jamabandi / Fard Land Record',
      'Orchard Plan / Packhouse Estimate',
      'Bank Account Passbook & Caste Certificate (if SC)',
    ],
    applicationProcedure: [
      'Visit punjabagro.gov.in or horticulture.punjab.gov.in and contact your District Horticulture Officer (DHO).',
      'Submit your orchard plantation or on-farm packhouse application with Jamabandi land records.',
      'Post departmental sanction and physical inspection, the subsidy is transferred directly to your bank account.',
    ],
    officialUrl: 'https://punjabagro.gov.in/',
    logoUrl: '/src/assets/images/schemes/punjab-kinnow-horticulture-clusters.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'punjab-underground-pipeline-irrigation',
    name: 'Punjab Underground Pipeline System (UGPS) Irrigation Subsidy Scheme',
    shortName: 'Punjab UGPS Irrigation',
    governmentLevel: 'State',
    stateName: 'Punjab',
    category: 'Irrigation',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Water conservation infrastructure scheme by the Department of Soil & Water Conservation, Government of Punjab, offering 50%–90% subsidies to lay underground HDPE/PVC irrigation pipelines replacing open earthen channels that waste 20%–30% water.',
    objectives: [
      'Eliminate seepage and evaporation water losses from open field irrigation channels (Khals).',
      'Reclaim valuable cultivable land occupied by surface water channels back into crop production.',
      'Supply pressurized water cleanly from tube wells, canal moghas, and treated STP reuse projects.',
    ],
    benefits:
      'Direct financial subsidy of 50% of pipe & installation cost (up to ₹60,000/ha ceiling for individuals) and up to 90% subsidy for community/SC/group underground pipeline projects laying ISI-certified HDPE/PVC pipes.',
    eligibilitySummary:
      'Individual farmers, group co-sharers, and Panchayat water committees in Punjab owning cultivable land served by an existing tube well, canal outlet, or lift pump.',
    eligibilityRules: {
      states: ['Punjab'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Large (> 10 ha)'],
      minLandAcres: 0.5,
      department: 'Department of Soil & Water Conservation, Government of Punjab',
      status: 'Active',
      referenceUrl: 'https://agri.punjab.gov.in/',
      notes: [
        'Community pipeline projects sharing one tube well or canal mogha receive priority and higher 90% group subsidy.',
        'Pipelines must be buried at prescribed soil depth using department-verified ISI-marked pipes.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Punjab Residence Proof',
      'Jamabandi / Fard & Khasra Map (Shajra)',
      'Joint Co-Sharer Affidavit (for community pipelines)',
      'Bank Passbook Details & Pipe Purchase Bills',
    ],
    applicationProcedure: [
      'Visit dswcpunjab.gov.in or your Sub-Divisional Soil Conservation Officer (SDSCO) office.',
      'Apply for UGPS survey; technical staff prepares trench layout and cost estimate.',
      'Lay approved pipelines after sanction; post measurement verification, subsidy is released via DBT.',
    ],
    officialUrl: 'https://dswcpunjab.gov.in/',
    logoUrl: '/src/assets/images/schemes/punjab-underground-pipeline-irrigation.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 21. RAJASTHAN (2 new)
  {
    slug: 'rajasthan-gopal-credit-card',
    name: 'Rajasthan Gopal Credit Card Dairy Loan Scheme',
    shortName: 'Gopal Credit Card RJ',
    governmentLevel: 'State',
    stateName: 'Rajasthan',
    category: 'Dairy, Livestock & Fisheries',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
    overview:
      'Dedicated zero-interest short-term dairy working capital scheme by the Co-operative Department, Government of Rajasthan, providing up to ₹1,00,000 collateral-free credit through Cooperative Banks to Gopalak dairy farmers for cattle shed, fodder, chaff cutters, and milking utensils.',
    objectives: [
      'Extend KCC-style formal interest-free credit specifically to dairy and livestock rearing families (Gopalaks).',
      'Support construction of clean animal sheds, fodder troughs, chaff cutters, and veterinary feed storage.',
      'Eliminate private moneylender interest burdens on small rural milk producers.',
    ],
    benefits:
      'Short-term interest-free working capital loan up to ₹1,00,000 for 1 year (zero interest when repaid within schedule via Central Cooperative Banks / Gram Seva Sahakari Samitis), plus free RuPay Gopal Credit Card.',
    eligibilitySummary:
      'Resident dairy farmers (Gopalaks) in Rajasthan who supply milk to Cooperative Dairy Societies (Saras / Milk Unions) and hold Jan Aadhaar ID with zero cooperative default.',
    eligibilityRules: {
      states: ['Rajasthan'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
      department: 'Department of Co-operation (RajSahakar), Government of Rajasthan',
      status: 'Active',
      referenceUrl: 'https://rajkisan.rajasthan.gov.in/',
      notes: [
        'Primary Dairy Cooperative Society membership and active milk pouring record are verified online.',
        'Timely 1-year repayment keeps the ₹1 lakh loan 100% interest-free.',
      ],
    },
    requiredDocuments: [
      'Jan Aadhaar Card & Aadhaar Card',
      'Rajasthan SSO ID Login',
      'Primary Milk Producers Cooperative Society (Dairy) Membership Passbook',
      'Bank Passbook & Photograph',
    ],
    applicationProcedure: [
      'Visit rajsahakar.rajasthan.gov.in or your nearest e-Mitra kiosk / Gram Seva Sahakari Samiti (PACS).',
      'Log in with your Rajasthan SSO ID and apply under "Gopal Credit Card Scheme".',
      'Upon Dairy Union & Cooperative Bank verification, ₹1 lakh limit is sanctioned on your Gopal Credit Card.',
    ],
    officialUrl: 'https://rajsahakar.rajasthan.gov.in/',
    logoUrl: '/src/assets/images/schemes/rajasthan-gopal-credit-card.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'rajasthan-cm-kisan-samman-nidhi',
    name: 'Rajasthan Mukhyamantri Kisan Samman Nidhi Yojana',
    shortName: 'CM Kisan Nidhi RJ',
    governmentLevel: 'State',
    stateName: 'Rajasthan',
    category: 'Income Support',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'State annual cash-transfer top-up scheme by the Government of Rajasthan supplementing the Central PM-KISAN grant with direct state installments to bolster cultivation liquidity for resident farmers across all districts.',
    objectives: [
      'Increase total assured yearly direct income support for Rajasthan farmers over and above PM-KISAN.',
      'Help landholding cultivators procure certified seeds, gypsum, and fertilizers timely before Kharif/Rabi.',
      'Deliver zero-leakage transfers through Aadhaar and Jan Aadhaar DBT linkage.',
    ],
    benefits:
      'Additional state grant of ₹3,000 per year (enhanced from ₹2,000 in State Budget updates) in three annual installments directly to Aadhaar-seeded bank accounts, lifting total annual PM-KISAN + State assistance to ₹9,000 per farmer family.',
    eligibilitySummary:
      'Resident landholding farmer families of Rajasthan who are registered and active, e-KYC verified beneficiaries under Central PM-KISAN.',
    eligibilityRules: {
      states: ['Rajasthan'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Large (> 10 ha)'],
      minLandAcres: 0.1,
      department: 'Department of Co-operation & Agriculture, Government of Rajasthan',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/',
      notes: [
        'Active PM-KISAN farmers in Rajasthan with completed Aadhaar e-KYC and land seeding receive automatic state top-up credits.',
        'Status can be checked via RajKisan Sathi or Cooperative Department portals.',
      ],
    },
    requiredDocuments: [
      'PM-KISAN Registration ID & Aadhaar Card',
      'Jan Aadhaar Card of Rajasthan',
      'Jamabandi Land Holding Record',
      'Aadhaar-seeded Bank Account',
    ],
    applicationProcedure: [
      'Ensure your PM-KISAN registration, land seeding, and Aadhaar e-KYC are verified at your Patwari / e-Mitra centre.',
      'Verify beneficiary synchronization on rajkisan.rajasthan.gov.in.',
      'State top-up installments are transferred automatically via DBT alongside seasonal releases.',
    ],
    officialUrl: 'https://rajkisan.rajasthan.gov.in/',
    logoUrl: '/src/assets/images/schemes/rajasthan-cm-kisan-samman-nidhi.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 22. SIKKIM (2 new)
  {
    slug: 'sikkim-dairy-milk-incentive',
    name: 'Sikkim Dairy Milk Production Incentive Scheme (₹8/Litre Bonus)',
    shortName: 'Sikkim Milk Incentive',
    governmentLevel: 'State',
    stateName: 'Sikkim',
    category: 'Dairy, Livestock & Fisheries',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
    overview:
      'State milk producer welfare scheme by the Animal Husbandry & Veterinary Services Department, Government of Sikkim, rewarding dairy farmers who pour milk through village dairy cooperative societies with a direct ₹8 per litre DBT bonus.',
    objectives: [
      'Increase household returns for rural mountain dairy farmers above standard cooperative milk procurement prices.',
      'Expand organized Cooperative Milk Union (Sikkim Milk) collection across all six districts.',
      'Encourage youth and women SHGs to maintain high-yielding dairy cattle in Sikkim.',
    ],
    benefits:
      'Direct State Government incentive of ₹8 per litre of fresh milk supplied through registered Multi-Purpose Cooperative Societies (MPCS) affiliated with the Sikkim Milk Union, credited directly into farmers’ bank accounts.',
    eligibilitySummary:
      'Resident dairy farmers of Sikkim who are active members of village Dairy Cooperative Societies (MPCS) pouring quality milk regularly.',
    eligibilityRules: {
      states: ['Sikkim'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
      department: 'Animal Husbandry & Veterinary Services Dept., Government of Sikkim',
      status: 'Active',
      referenceUrl: 'https://ahvs.sikkim.gov.in/',
      notes: [
        'Digital milk collection slips at MPCS centres determine verified monthly pouring volume.',
        'Combined with standard milk payment, dairy producers earn highly remunerative per-litre returns.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Sikkim Subject / COI',
      'Village MPCS / Dairy Cooperative Membership ID',
      'Bank Account Passbook (DBT enabled)',
      'Digital Milk Pouring Card',
    ],
    applicationProcedure: [
      'Enroll with your nearest village Milk Producers Cooperative Society (MPCS) affiliated to Sikkim Milk Union or check sikkim.gov.in.',
      'Submit Aadhaar and bank KYC details to link your cooperative pouring code.',
      'Pour milk daily; ₹8/litre incentive is credited monthly via DBT based on verified cooperative logs.',
    ],
    officialUrl: 'https://www.sikkim.gov.in/',
    logoUrl: '/src/assets/images/schemes/sikkim-dairy-milk-incentive.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'sikkim-pig-production-cardamom-insurance',
    name: 'Sikkim Pig Production Incentive & Large Cardamom Crop Support Scheme',
    shortName: 'Sikkim Pig & Cardamom',
    governmentLevel: 'State',
    stateName: 'Sikkim',
    category: 'Dairy, Livestock & Fisheries',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
    overview:
      'State rural production-incentive package by the Government of Sikkim combining ₹5,000 per fattened pig incentive (under Sikkim Pig Production Incentive Scheme) with Sikkim’s Large Cardamom revival & organic planting assistance.',
    objectives: [
      'Make Sikkim self-sufficient in hygienic pork production and boost traditional farm incomes.',
      'Rejuvenate disease-free Large Cardamom (Amomum subulatum) plantations across mid-hill GPU clusters.',
      'Deliver transparent per-unit DBT incentives directly after Gram Panchayat Unit (GPU) verification.',
    ],
    benefits:
      'Direct cash incentive of ₹5,000 per market-weight pig (min. 90 kg) reared and marketed under the Sikkim Pig Production Incentive Scheme, alongside subsidized organic Large Cardamom planting suckers and shade-tree support.',
    eligibilitySummary:
      'Resident farmers and livestock rearers in Sikkim possessing Sikkim Subject / COI verified by Block Veterinary Officers and Agriculture Inspectors.',
    eligibilityRules: {
      states: ['Sikkim'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
      department: 'AH&VS and Horticulture Departments, Government of Sikkim',
      status: 'Active',
      referenceUrl: 'https://agri.sikkim.gov.in/',
      notes: [
        'Pig rearers must register ear-tagged piglets through Block Veterinary Dispensaries and achieve >=90 kg live weight.',
        'Large cardamom suckers are supplied through Spices Board / State Horticulture nurseries.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Sikkim Subject / COI',
      'GPU Panchayat Recommendation & Veterinary Ear-Tag Record',
      'Land Record / Parcha (for Cardamom Replanting)',
      'Bank Account Passbook Details',
    ],
    applicationProcedure: [
      'Register your piggery unit or cardamom replanting plot at your GPU / Block Veterinary / Horticulture Office (sikkim.gov.in).',
      'Complete ear-tagging / nursery sapling verification with departmental field officers.',
      'Submit harvest/weighing verification certificates to receive DBT production incentives.',
    ],
    officialUrl: 'https://www.sikkim.gov.in/',
    logoUrl: '/src/assets/images/schemes/sikkim-pig-production-cardamom-insurance.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 23. TAMIL NADU (2 new)
  {
    slug: 'tamil-nadu-cm-mannuyir-kaathu',
    name: 'Tamil Nadu CM’s Mannuyir Kaathu Mannuyir Kaappom (Soil Health Mission)',
    shortName: 'Mannuyir Kaathu TN',
    governmentLevel: 'State',
    stateName: 'Tamil Nadu',
    category: 'Soil Management',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Dedicated soil biodiversity and organic carbon restoration campaign by the Department of Agriculture & Farmers Welfare, Government of Tamil Nadu, supplying subsidized green manure (Daincha/Sunhemp) seeds, bio-fertilizers, and vermicompost units.',
    objectives: [
      'Restore soil organic matter, beneficial earthworms, and microbial health across Tamil Nadu farmlands.',
      'Promote green manuring (Kolinji, Daincha, Sunhemp) prior to Kharif/Samba paddy transplanting.',
      'Supply subsidized vermicompost beds, liquid bio-fertilizers, and neem-based botanical pest kits.',
    ],
    benefits:
      'Subsidized green manure seeds (up to 50%–100% subsidized packet distribution under annual block targets), subsidized Azospirillum / Phosphobacteria bio-fertilizers, and capital assistance for permanent vermicompost & soil reclamation gypsum units.',
    eligibilitySummary:
      'Resident farmers cultivating land in Tamil Nadu enrolled on the Uzhavan App / TNAGRISNET portal holding Chitta & Adangal land records.',
    eligibilityRules: {
      states: ['Tamil Nadu'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Large (> 10 ha)'],
      minLandAcres: 0.25,
      department: 'Department of Agriculture & Farmers Welfare, Tamil Nadu',
      status: 'Active',
      referenceUrl: 'https://www.tnagrisnet.tn.gov.in/',
      notes: [
        'Green manure seeds are distributed through Block Agricultural Extension Centres ahead of monsoon sowing.',
        'Covers problematic alkaline/saline soil reclamation with gypsum/zinc supplementation as per Soil Health Card.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Smart Ration Card',
      'Chitta & Adangal Land Extract',
      'Uzhavan App / TNAGRISNET Registration',
      'Bank Passbook Details',
    ],
    applicationProcedure: [
      'Register online via Uzhavan App or www.tnagrisnet.tn.gov.in (or visit your Block Agricultural Extension Centre).',
      'Select Mannuyir Kaathu Green Manure / Bio-Fertilizer / Soil Reclamation subsidy components.',
      'Collect seeds & bio-inputs at subsidized rates from Agricultural Extension Centres post officer verification.',
    ],
    officialUrl: 'https://www.tnagrisnet.tn.gov.in/',
    logoUrl: '/src/assets/images/schemes/tamil-nadu-cm-mannuyir-kaathu.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'tamil-nadu-uzhavar-sandhai-market',
    name: 'Tamil Nadu Uzhavar Sandhai (Direct Farmers’ Market) Scheme',
    shortName: 'Uzhavar Sandhai TN',
    governmentLevel: 'State',
    stateName: 'Tamil Nadu',
    category: 'Agricultural Marketing',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
    overview:
      'Pioneering direct farm-to-consumer marketing network run by the Department of Agricultural Marketing & Agri Business, Government of Tamil Nadu, providing zero-rent market stalls, free electronic weighing scales, and free bus transport for farmers to sell fresh vegetables & fruits directly.',
    objectives: [
      'Eliminate commission agents so farmers earn 100% of direct retail prices while consumers buy fresh produce fairly.',
      'Operate over 180 clean, covered Uzhavar Sandhai market complexes across municipalities and towns.',
      'Provide free Tamil Nadu State Transport Corporation (TNSTC) pass/allowance for transporting farm produce up to 40 km.',
    ],
    benefits:
      'Zero shop rent or mandi commission fees, free covered sales stalls, free calibrated electronic weighing scales, cold storage access, and free TNSTC public bus transport for produce up to 40 kg/50 kg daily for registered farmers.',
    eligibilitySummary:
      'Active vegetable, fruit, flower, and greens growers in Tamil Nadu holding a valid Uzhavar Sandhai Identity Card issued by Agricultural Marketing Officers.',
    eligibilityRules: {
      states: ['Tamil Nadu'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
      department: 'Dept. of Agricultural Marketing & Agri Business, Tamil Nadu',
      status: 'Active',
      referenceUrl: 'https://tnhorticulture.tn.gov.in/',
      notes: [
        'Only genuine producers (not middlemen traders) verified by Village Administrative Officers receive Uzhavar Sandhai ID cards.',
        'Daily floor ceiling rates are fixed transparently each morning inside every Sandhai.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Passport Photograph',
      'VAO Cultivation Certificate / Adangal (verifying own vegetable/fruit harvest)',
      'Horticulture / Agriculture Field Officer Verification',
      'Application for Uzhavar Sandhai Farmer ID Card',
    ],
    applicationProcedure: [
      'Approach the Administrative Officer at your nearest Uzhavar Sandhai or visit tnagrisnet.tn.gov.in.',
      'Submit VAO/Adangal proof confirming you actively grow fruits, vegetables, or greens.',
      'Collect your photo-bearing Uzhavar Sandhai Identity Card for daily free stall allotment and weighing access.',
    ],
    officialUrl: 'https://www.tnagrisnet.tn.gov.in/',
    logoUrl: '/src/assets/images/schemes/tamil-nadu-uzhavar-sandhai-market.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 24. TELANGANA (2 new)
  {
    slug: 'telangana-rythu-bima-insurance',
    name: 'Telangana Rythu Bima (Farmer Group Life Insurance Scheme)',
    shortName: 'Telangana Rythu Bima',
    governmentLevel: 'State',
    stateName: 'Telangana',
    category: 'Farmer Pension & Welfare',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Zero-premium group life insurance programme funded 100% by the Government of Telangana in partnership with LIC of India, delivering immediate financial relief of ₹5,00,000 to the nominee within 10 days in case of an enrolled farmer’s demise.',
    objectives: [
      'Provide universal social & financial security to bereaved farming families regardless of cause of death.',
      'Pay the entire annual LIC group insurance premium directly from the Telangana State budget.',
      'Settle ₹5 lakh claims rapidly into the family nominee’s bank account without complex legal delays.',
    ],
    benefits:
      'Assured life insurance sum of ₹5,00,000 paid directly to the registered nominee’s bank account in the event of natural or accidental death of an enrolled farmer aged 18–59 (100% premium paid by State Government).',
    eligibilitySummary:
      'Pattadar landowning farmers in Telangana aged between 18 and 59 years holding valid digital Pattadar Passbooks / RoFR pattas registered with Mandal Agriculture Officers.',
    eligibilityRules: {
      states: ['Telangana'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Large (> 10 ha)'],
      minLandAcres: 0.05,
      department: 'Department of Agriculture & Co-operation, Telangana (with LIC)',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/',
      notes: [
        'Subscriber age must be between 18 and 59 years on the annual policy renewal date (August 14).',
        'Farmers holding valid digital Pattadar Passbooks or tribal RoFR pattas are eligible regardless of acreage.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card (Age 18–59 years)',
      'Digital Pattadar Passbook / RoFR Land Patta',
      'Nominee Aadhaar & Bank Account Details',
      'Rythu Bima Enrollment Form submitted to Mandal AEO',
    ],
    applicationProcedure: [
      'Visit agri.telangana.gov.in or your local Rythu Vedika / Mandal Agriculture Extension Officer (AEO).',
      'Submit Pattadar Passbook, Aadhaar, and Nominee KYC during annual new-enrollment/renewal drives.',
      'Receive your LIC Group Insurance Master Certificate ID; State pays the full annual premium.',
    ],
    officialUrl: 'https://agri.telangana.gov.in/',
    logoUrl: '/src/assets/images/schemes/telangana-rythu-bima-insurance.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: true,
  },
  {
    slug: 'telangana-indiramma-athmeeya-bharosa',
    name: 'Telangana Indiramma Athmeeya Bharosa Scheme (Landless Farm Labourers)',
    shortName: 'Indiramma Bharosa TS',
    governmentLevel: 'State',
    stateName: 'Telangana',
    category: 'Income Support',
    targetCategories: ['Landless / Tenant'],
    overview:
      'State direct income-assistance programme by the Government of Telangana supporting landless rural agricultural labour families (not owning land under Rythu Bharosa) with annual DBT cash grants to strengthen livelihood security.',
    objectives: [
      'Extend parallel annual financial support to landless agricultural labourers alongside Rythu Bharosa landowners.',
      'Verify genuine agricultural wage workers transparently using MGNREGA job-card work records.',
      'Transfer seasonal financial assistance straight into the female/head household bank account.',
    ],
    benefits:
      'Annual financial assistance of ₹12,000 per eligible landless agricultural labour family (released in two equal installments of ₹6,000 ahead of cropping seasons) via Direct Benefit Transfer.',
    eligibilitySummary:
      'Resident landless agricultural labour families in rural Telangana holding valid Ration/Job Cards (min. 20 days MGNREGA work verified) and owning zero agricultural land.',
    eligibilityRules: {
      states: ['Telangana'],
      farmerCategories: ['Landless / Tenant'],
      maxLandAcres: 0,
      department: 'Department of Panchayat Raj, Rural Development & Agriculture, Telangana',
      status: 'Active',
      referenceUrl: 'https://telangana.gov.in/',
      notes: [
        'Households must NOT own agricultural land or receive Rythu Bharosa landholder assistance.',
        'At least 20 days of agricultural/MGNREGA labour work in the preceding year is verified at Gram Sabhas.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Telangana Food Security (Ration) Card',
      'MGNREGA Job Card',
      'Gram Sabha Verification Record',
      'Aadhaar-linked Active Bank Account Passbook',
    ],
    applicationProcedure: [
      'Check Gram Sabha beneficiary verification lists or Praja Palana / Indiramma Athmeeya Bharosa guidelines via rythubharosa.telangana.gov.in.',
      'Submit Aadhaar, Ration Card, and MGNREGA job card at your Gram Panchayat / Mandal Praja Parishad office.',
      'Once verified as a landless agricultural labour household, seasonal DBT credits of ₹6,000 commence.',
    ],
    officialUrl: 'https://rythubharosa.telangana.gov.in/',
    logoUrl: '/src/assets/images/schemes/telangana-indiramma-athmeeya-bharosa.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 25. TRIPURA (2 new)
  {
    slug: 'tripura-mukhyamantri-prani-sampad',
    name: 'Tripura Mukhyamantri Prani Sampad Bikash Yojana (MPSBY)',
    shortName: 'Prani Sampad Tripura',
    governmentLevel: 'State',
    stateName: 'Tripura',
    category: 'Dairy, Livestock & Fisheries',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Landless / Tenant'],
    overview:
      'Statewide livestock asset & entrepreneurship mission by the Animal Resources Development Department (ARDD), Government of Tripura, distributing heavily subsidized dairy cow, piggery, goatery, and dual-purpose poultry units across rural and ADC blocks.',
    objectives: [
      'Achieve self-sufficiency in milk, eggs, and meat across Tripura while generating rural self-employment.',
      'Provide improved breeds (Black Bengal goat, Hampshire/Large White pig, Crossbred cattle, Kuroiler/RIR poultry) with feed support.',
      'Ensure up to 75%–90% effective grant support for tribal, SC, and rural poor livestock keepers.',
    ],
    benefits:
      'Subsidized livestock units with 75%–90% grant support (depending on ST/SC/BPL vs General category and unit type) covering crossbred dairy heifers, 10+1/2+1 piggery, 4+1 goatry, and 50-bird backyard poultry with initial concentrated feed & veterinary cover.',
    eligibilitySummary:
      'Resident farmers, rural youth, and women SHGs in Tripura holding Ration Card/PRTC and adequate backyard/shed space for livestock rearing.',
    eligibilityRules: {
      states: ['Tripura'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Landless / Tenant'],
      department: 'Animal Resources Development Department (ARDD), Government of Tripura',
      status: 'Active',
      referenceUrl: 'https://agri.tripura.gov.in/',
      notes: [
        'Implemented across all Gram Panchayats and TTAADC Village Committees via Veterinary Centres.',
        'Veterinary Officers provide free vaccination, deworming, and artificial insemination follow-up.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & PRTC / Tripura Ration Card',
      'Caste / BPL Certificate (if applicable)',
      'Shed Availability Verification by Veterinary Officer',
      'Bank Passbook & Photograph',
    ],
    applicationProcedure: [
      'Visit ardd.tripura.gov.in or your nearest Block Veterinary Hospital / ARDD Sector Office.',
      'Submit the MPSBY livestock unit application during Panchayat/ADC selection drives.',
      'Upon beneficiary approval and training, collect livestock, feed, and health cards from the Block Veterinary camp.',
    ],
    officialUrl: 'https://ardd.tripura.gov.in/',
    logoUrl: '/src/assets/images/schemes/tripura-mukhyamantri-prani-sampad.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'tripura-prani-palak-samman-nidhi',
    name: 'Tripura Mukhyamantri Prani Palak Samman Nidhi Scheme',
    shortName: 'Prani Palak Tripura',
    governmentLevel: 'State',
    stateName: 'Tripura',
    category: 'Income Support',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Landless / Tenant'],
    overview:
      'Dedicated annual direct cash incentive scheme by the Government of Tripura supporting active livestock and poultry rearers (who often lack agricultural crop land) with ₹6,000 yearly working-capital support modeled parallel to PM-KISAN.',
    objectives: [
      'Extend assured ₹6,000 annual cash support specifically to livestock farmers excluded from land-based farmer cash grants.',
      'Support fodder, mineral mixture, and veterinary hygiene expenditure across dairy, piggery, and poultry households.',
      'Boost women-led and tribal backyard animal husbandry across Tripura.',
    ],
    benefits:
      'Annual financial assistance of ₹6,000 per eligible livestock farmer family credited directly into Aadhaar-linked bank accounts in equal installments.',
    eligibilitySummary:
      'Permanent resident livestock, piggery, goat, or poultry farmers of Tripura registered in the State ARDD livestock census / dairy society and NOT receiving PM-KISAN crop land grants.',
    eligibilityRules: {
      states: ['Tripura'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Landless / Tenant'],
      department: 'Animal Resources Development Department (ARDD), Government of Tripura',
      status: 'Active',
      referenceUrl: 'https://tripura.gov.in/',
      notes: [
        'One beneficiary per family actively rearing minimum threshold cattle, pigs, goats, or poultry.',
        'Household must not be a government employee, pensioner, or income tax payer.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Tripura Ration Card / PRTC',
      'Livestock Ownership Verification Certificate from ARDD Veterinary Officer',
      'Aadhaar-linked Bank Account Passbook',
      'Self-Declaration of Non-Overlap with PM-KISAN (where required)',
    ],
    applicationProcedure: [
      'Visit ardd.tripura.gov.in or your local Veterinary Dispensary / Panchayat Office.',
      'Submit livestock registration and bank details for field tagging verification by ARDD staff.',
      'Once approved in the District Prani Palak list, receive seasonal DBT cash transfers.',
    ],
    officialUrl: 'https://ardd.tripura.gov.in/',
    logoUrl: '/src/assets/images/schemes/tripura-prani-palak-samman-nidhi.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 26. UTTAR PRADESH (2 new)
  {
    slug: 'uttar-pradesh-nand-baba-milk-mission',
    name: 'Uttar Pradesh Nand Baba Milk Mission (Nandini Krishak Samriddhi Yojana)',
    shortName: 'UP Nand Baba Mission',
    governmentLevel: 'State',
    stateName: 'Uttar Pradesh',
    category: 'Dairy, Livestock & Fisheries',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Flagship state white-revolution mission by the Dairy Development Department, Government of Uttar Pradesh, subsidizing high-yielding indigenous cattle breeds (Sahiwal, Gir, Tharparkar, Gangatiri) to establish 25-cow commercial dairy farms and rural cooperative milk networks.',
    objectives: [
      'Promote high-yielding indigenous (Desi) dairy cattle breeds across all 75 districts of Uttar Pradesh.',
      'Establish profitable 25-cow Nandini Krishak Samriddhi dairy farms and 5-to-15 cow mini-dairy units.',
      'Provide assured village-level milk collection centres and cattle nutrition/ear-tagging support.',
    ],
    benefits:
      '50% capital subsidy up to ₹31.25 lakh (on ₹62.50 lakh unit cost) for establishing 25 indigenous-breed cow units under Nandini Krishak Samriddhi Yojana, plus subsidies under Mukhyamantri Swadeshi Gau Samvardhan Yojana (40% up to ₹80,000 for 2 cows).',
    eligibilitySummary:
      'Resident farmers and dairy entrepreneurs in Uttar Pradesh with minimum 0.5–1.5 acres fodder/shed land (depending on component) and minimum 3 years cattle-rearing experience.',
    eligibilityRules: {
      states: ['Uttar Pradesh'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
      minLandAcres: 0.5,
      department: 'Dairy Development Department (Nand Baba Milk Mission), Uttar Pradesh',
      status: 'Active',
      referenceUrl: 'https://agriculture.up.gov.in/',
      notes: [
        'Cows must belong to approved indigenous breeds (Sahiwal, Gir, Tharparkar, Gangatiri) sourced outside UP for NKSY.',
        'Selection is conducted via transparent district e-lottery when applications exceed district quota.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & UP Domicile Certificate',
      'Khatauni Land Record (Shed & Green Fodder Plot)',
      'Detailed Dairy Project Cost & Bank Sanction / Margin Proof',
      'Aadhaar-linked Bank Passbook & Experience Certificate',
    ],
    applicationProcedure: [
      'Visit nandbabadugdhmission.up.gov.in and select "Nandini Krishak Samriddhi" or "Swadeshi Gau Samvardhan".',
      'Apply online uploading land Khatauni, shed map, and project details before closing date.',
      'After district e-lottery approval and cattle procurement with ear-tagging, subsidies are paid via DBT.',
    ],
    officialUrl: 'https://nandbabadugdhmission.up.gov.in/',
    logoUrl: '/src/assets/images/schemes/uttar-pradesh-nand-baba-milk-mission.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'uttar-pradesh-khet-talab-yojana',
    name: 'Uttar Pradesh Khet Talab Yojana (Farm Pond Rainwater Harvesting Subsidy)',
    shortName: 'UP Khet Talab Yojana',
    governmentLevel: 'State',
    stateName: 'Uttar Pradesh',
    category: 'Irrigation',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
    overview:
      'Soil & water conservation scheme by the Department of Agriculture, Government of Uttar Pradesh, subsidizing individual rainwater-harvesting farm ponds (small 22×20×3m and medium 35×30×3m) to recharge groundwater and provide supplemental irrigation across Bundelkhand and rainfed districts.',
    objectives: [
      'Harvest monsoon surface runoff directly on farmers’ fields for life-saving Rabi & Kharif irrigation.',
      'Boost declining groundwater levels especially in Bundelkhand, Vindhya, and dark-zone blocks.',
      'Deliver transparent 50% excavation subsidy via online token booking and DBT.',
    ],
    benefits:
      'Flat 50% government subsidy on farm pond construction: ₹52,500 subsidy on small Khet Talab (unit cost ₹1,05,000) and ₹1,14,200 subsidy on medium Khet Talab (unit cost ₹2,28,400), plus micro-irrigation pipeline priority.',
    eligibilitySummary:
      'Resident farmers in Uttar Pradesh registered on the UP Agriculture Portal holding sufficient contiguous cultivable land without waterlogging.',
    eligibilityRules: {
      states: ['Uttar Pradesh'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
      minLandAcres: 0.5,
      department: 'Department of Agriculture (Bhumi Sanrakshan), Uttar Pradesh',
      status: 'Active',
      referenceUrl: 'https://agriculture.up.gov.in/',
      notes: [
        'Applicants generate an online booking token on AgriDarshan / UP Agriculture and deposit nominal ₹1,000 token security.',
        'Pond site must pass Soil Conservation Officer pre-verification and post-excavation geo-tagging.',
      ],
    },
    requiredDocuments: [
      'UP Farmer Registration ID (Kisan Panjikaran) & Aadhaar Card',
      'Land Record (Khatauni)',
      'Khet Talab Online Token Booking Slip',
      'Aadhaar-linked Bank Passbook',
    ],
    applicationProcedure: [
      'Visit agridarshan.up.gov.in or agriculture.up.gov.in during open Khet Talab booking windows.',
      'Generate an online token for a Small or Medium pond and upload your Khatauni.',
      'Post Soil Conservation Officer geo-verification of excavation stages, 50% subsidy is credited via DBT.',
    ],
    officialUrl: 'https://agridarshan.up.gov.in/',
    logoUrl: '/src/assets/images/schemes/uttar-pradesh-khet-talab-yojana.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },

  // 27. UTTARAKHAND (2 new)
  {
    slug: 'uttarakhand-mukhyamantri-polyhouse',
    name: 'Uttarakhand Mukhyamantri Polyhouse Protected Cultivation Scheme',
    shortName: 'UK CM Polyhouse',
    governmentLevel: 'State',
    stateName: 'Uttarakhand',
    category: 'Horticulture & Inputs',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
    overview:
      'State protected-horticulture flagship mission by the Department of Horticulture & Food Processing, Government of Uttarakhand, offering up to 80% subsidy for smallholders to build mountain-adapted polyhouses (50 sqm to 500 sqm) for high-value off-season vegetables and floriculture.',
    objectives: [
      'Multiply per-nali hill farm income up to 4× through climate-protected off-season capsicum, tomato, and flowers.',
      'Shield delicate mountain horticultural crops from frost, hail, hailstones, and wild animals.',
      'Provide subsidized drip irrigation and quality hybrid seedlings inside sanctioned polyhouses.',
    ],
    benefits:
      'Up to 80% capital subsidy (50% State + 30% convergence/additional state support) on tubular/naturally ventilated polyhouses ranging from 50 sq.m, 100 sq.m, and 200 sq.m up to 500 sq.m units across hill and plain districts.',
    eligibilitySummary:
      'Resident farmers and orchardists of Uttarakhand owning suitable levelled terrace/plain land (verified Khatauni) with assured water access for protected farming.',
    eligibilityRules: {
      states: ['Uttarakhand'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
      department: 'Department of Horticulture & Food Processing, Uttarakhand',
      status: 'Active',
      referenceUrl: 'https://horticulture.uk.gov.in/',
      notes: [
        'Beneficiaries contribute just 20% margin share; departmental teams inspect site levelling before sanction.',
        'Smaller 50–100 sqm sizes specifically accommodate fragmented mountain terraces.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Uttarakhand Domicile Certificate',
      'Land Record (Khatauni showing sufficient terrace/plot area)',
      'Bank Account Passbook Details',
      'Passport Photograph & Mobile Number',
    ],
    applicationProcedure: [
      'Visit shm.uk.gov.in (or horticulture.uk.gov.in) or apply at your Block Horticulture Mobile Team / District Horticulture Office.',
      'Choose desired polyhouse dimension (50–500 sqm) and submit Khatauni records.',
      'Deposit 20% beneficiary share upon selection; empaneled fabricators erect the polyhouse for DBT settlement.',
    ],
    officialUrl: 'https://shm.uk.gov.in/',
    logoUrl: '/src/assets/images/schemes/uttarakhand-mukhyamantri-polyhouse.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
  {
    slug: 'uttarakhand-apple-mission',
    name: 'Uttarakhand Apple Mission (Ultra-High Density Orchard Subsidy)',
    shortName: 'UK Apple Mission',
    governmentLevel: 'State',
    stateName: 'Uttarakhand',
    category: 'Horticulture & Inputs',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
    overview:
      'Dedicated temperate horticulture mission by the Government of Uttarakhand enabling hill growers in Uttarkashi, Chamoli, Tehri, Rudraprayag, Pithoragarh, and Nainital to establish ultra-high-density (UHD) apple orchards with early 2nd-year fruiting.',
    objectives: [
      'Replace aging low-yield apple trees with international virus-free clonal rootstock UHD varieties.',
      'Provide integrated subsidies covering imported rootstock saplings, trellis systems, drip irrigation, and anti-hail nets.',
      'Make Uttarakhand a premier high-quality Himalayan apple, kiwi, and walnut producing hub.',
    ],
    benefits:
      '80% capital subsidy (60% State + 20% MIDH/bank/farmer structured model—20% beneficiary share) on ultra-high-density apple orchards (2 to 20 Nali units), covering rootstock saplings, iron trellis, drip system, and anti-hail nets.',
    eligibilitySummary:
      'Permanent resident farmers and orchardists in temperate elevation belts of Uttarakhand holding verified Khatauni orchard land (minimum 2 Nali / ~400 sqm).',
    eligibilityRules: {
      states: ['Uttarakhand'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)'],
      department: 'Department of Horticulture & Food Processing, Uttarakhand',
      status: 'Active',
      referenceUrl: 'https://www.myscheme.gov.in/schemes/vdaps',
      applicationPortalAvailable: false,
      notes: [
        'Applies to districts/blocks at 1,500–2,800m elevation suitable for high-density apple cultivation.',
        'Planting material is supplied strictly from accredited nurseries approved by the Horticulture Department.',
        'Applications are submitted offline through District/Chief Horticulture Officers and Horticulture Mobile Team Centres; official forms are hosted on shm.uk.gov.in.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Uttarakhand Domicile Certificate',
      'Khatauni Land Extract (min. 2 Nali to max. 20 Nali)',
      'Soil Suitability / Elevation Check by Horticulture Team',
      'Bank Passbook & Photograph',
    ],
    applicationProcedure: [
      'Official Application Portal Currently Unavailable online; refer to shm.uk.gov.in and apply offline through your District Horticulture Officer / Horticulture Mobile Team Centre.',
      'Get orchard slope, soil, and altitude inspected for Ultra-High Density apple feasibility.',
      'Deposit 20% farmer contribution upon sanction; accredited nurseries supply plants and trellis inputs.',
    ],
    officialUrl: 'https://shm.uk.gov.in/',
    logoUrl: '/src/assets/images/schemes/uttarakhand-apple-mission.png',
    lastVerifiedDate: '2026-12-10',
    isPopular: false,
  },

  // 28. WEST BENGAL (2 new)
  {
    slug: 'west-bengal-bangla-shasya-bima',
    name: 'West Bengal Bangla Shasya Bima (BSB) Zero-Premium Crop Insurance',
    shortName: 'Bangla Shasya Bima',
    governmentLevel: 'State',
    stateName: 'West Bengal',
    category: 'Crop Insurance',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Landless / Tenant'],
    overview:
      '100% State-funded zero-premium crop insurance scheme by the Department of Agriculture, Government of West Bengal, protecting Kharif & Rabi cultivators (including recorded Bargadars) against weather disasters and prevented sowing without charging farmers any premium.',
    objectives: [
      'Provide free comprehensive crop insurance across all districts of West Bengal with full premium paid by State Govt.',
      'Ensure fast satellite-assisted and Crop Cutting Experiment (CCE) loss assessment.',
      'Credit verified insurance claims directly into farmers’ bank accounts.',
    ],
    benefits:
      '100% State-borne insurance premium (farmers pay ₹0 for food crops/oilseeds) providing up to ₹18,000–₹40,000+ per acre assured coverage depending on crop (paddy, potato, wheat, maize, mustard, gram, jute) against weather yield losses.',
    eligibilitySummary:
      'All resident farmers, recorded Bargadars (sharecroppers), and Patta holders growing notified Kharif or Rabi crops in West Bengal (except urban Kolkata).',
    eligibilityRules: {
      states: ['West Bengal'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)', 'Medium (4-10 ha)', 'Landless / Tenant'],
      department: 'Department of Agriculture, Government of West Bengal',
      status: 'Active',
      referenceUrl: 'https://wb.gov.in/',
      notes: [
        'For notified crops other than commercial/potato, the Government of West Bengal pays 100% of the actuarial premium.',
        'Farmers registered under Krishak Bandhu enjoy simplified pre-filled BSB seasonal enrollment.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Voter ID (EPIC)',
      'Land Record (Porcha / RoR) or Bargadar Certificate',
      'Sowing Declaration Certificate verified by Gram Panchayat / ADA',
      'Active Bank Passbook Copy',
    ],
    applicationProcedure: [
      'Visit banglashasyabima.net or attend your Duare Sarkar / Block Assistant Director of Agriculture (ADA) camp before seasonal cut-off dates.',
      'Submit filled BSB enrollment form with Porcha/Bargadar and bank passbook copy (no fee for notified food crops).',
      'Download insurance policy certificate online and track claim settlements directly via Voter ID / Application ID.',
    ],
    officialUrl: 'https://banglashasyabima.net/',
    logoUrl: '/src/assets/images/schemes/west-bengal-bangla-shasya-bima.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: true,
  },
  {
    slug: 'west-bengal-jol-dharo-jol-bharo',
    name: 'West Bengal Jol Dharo Jol Bharo Water Conservation & Irrigation Scheme',
    shortName: 'Jol Dharo Jol Bharo WB',
    governmentLevel: 'State',
    stateName: 'West Bengal',
    category: 'Irrigation',
    targetCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
    overview:
      'Signature rainwater harvesting and tank-rejuvenation programme by the Water Resources Investigation & Development Department (WRIDD), Government of West Bengal, excavating & renovating ponds, check dams, and minor irrigation reservoirs alongside fisheries support.',
    objectives: [
      'Conserve monsoon rainwater in excavated village ponds (Pukur), jhoras, and check dams across lateritic & delta blocks.',
      'Provide assured Rabi & Boro crop irrigation alongside integrated pond aquaculture income.',
      'Prevent rural drinking water and groundwater table depletion in dry summer months.',
    ],
    benefits:
      'Full departmental excavation/re-excavation grants for community water harvesting structures and subsidized on-farm rainwater storage ponds/check-dams, plus convergence with Matir Srishti horticultural & fishery inputs.',
    eligibilitySummary:
      'Smallholder farmers, Water Users’ Associations (WUAs), Self-Help Groups, and Gram Panchayats in West Bengal offering suitable un-reclaimed catchment plots.',
    eligibilityRules: {
      states: ['West Bengal'],
      farmerCategories: ['Marginal (< 1 ha)', 'Small (1-2 ha)', 'Semi-Medium (2-4 ha)'],
      department: 'Water Resources Investigation & Development Dept. (WRIDD), West Bengal',
      status: 'Active',
      referenceUrl: 'https://wb.gov.in/',
      notes: [
        'Community water bodies and Matir Srishti dryland clusters (Bankura, Purulia, Jhargram, Birbhum, Paschim Medinipur, Paschim Bardhaman) receive top priority.',
        'Ponds excavated support dual irrigation + composite carp fishery.',
      ],
    },
    requiredDocuments: [
      'Aadhaar Card & Voter ID (EPIC)',
      'Land Porcha / RoR with Site Consent NOC',
      'Block Office / Panchayat Samiti Application',
      'WUA / Beneficiary Bank Details (if group)',
    ],
    applicationProcedure: [
      'Visit wbwridd.gov.in or contact your Block Development Officer (BDO) / Assistant Engineer (Agri-Irrigation) office.',
      'Submit a site proposal with Porcha/land consent for technical survey of water storage potential.',
      'Upon district approval, excavation works proceed under departmental supervision for seasonal irrigation.',
    ],
    officialUrl: 'https://wbwridd.gov.in/',
    logoUrl: '/src/assets/images/schemes/west-bengal-jol-dharo-jol-bharo.png',
    lastVerifiedDate: '2026-10-15',
    isPopular: false,
  },
];
