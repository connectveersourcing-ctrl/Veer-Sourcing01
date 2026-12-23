export interface CategoryFieldDef {
  key: string;
  label: string;
  placeholder?: string;
  type: 'text' | 'select';
  options?: string[];
  required?: boolean;
}

export interface SourcingCategory {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  summary: string;
  image?: string;
  imageAlt?: string;
  svgKey?: 'electrical' | 'textiles';
  itemExamples: string[];
  quoteChecklist: string[];
  builderFields: CategoryFieldDef[];
  primaryItemKey: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  location: string;
  summary: string;
  imageUrl: string;
  videoUrl?: string;
  date: string;
}

export interface SiteConfig {
  companyName: string;
  tagline: string;
  domain: string;
  email: string;
  whatsappNumber: string; // e.g. 91XXXXXXXXXX or empty [TO CONFIRM]
  phones: string;
  address: string;
  gstin: string;
  sheetUrl: string;
  cityPages: [string, string, string];
  heroHeadline: string;
  heroSubheadline: string;
  aboutHeading: string;
  aboutBody: string;
  responseTimeText: string;
}

export const LOGO_PATH =
  '/assets/aistudio/WhatsApp_Image_2026-12-23_at_7.09.49_PM_253d8f8b.jpeg';

export const HERO_IMAGE =
  '/src/assets/images/hero_veersourcing_1798036525076.jpg';

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  companyName: 'Veersourcing',
  tagline: 'Source. Supply. Succeed',
  domain: 'https://veersourcing.com',
  email: 'connect.veersourcing@gmail.com',
  whatsappNumber: '917676873015',
  phones: '+91 7676873015',
  address: 'Pune & Kolhapur, Maharashtra, India',
  gstin: '',
  sheetUrl: 'https://script.google.com/macros/s/AKfycbxJyPdBEUC287TvgXALfS5KlhvYaMXtTZ8sYDU92YJfpQ2i-Mbxm66qlzzb6qRCFSa8zw/exec',
  cityPages: ['Pune', 'Kolhapur', 'Online B2B Desk'],
  heroHeadline: 'Reliable B2B sourcing across seven industrial and agricultural categories',
  heroSubheadline:
    'Share your requirement once. Veersourcing connects buyers with suitable suppliers across farm produce, precision machining, packaging, polymers, electronics, electrical components, and textiles.',
  aboutHeading: 'One sourcing desk built for buyer clarity',
  aboutBody:
    'Veersourcing coordinates B2B sourcing between business buyers and supplying farms, workshops, manufacturers, and traders. We collect clear specifications upfront so every enquiry is matched cleanly without unnecessary back-and-forth.',
  responseTimeText: 'Get connected within 24 hours',
};

export const INDIAN_CITIES: string[] = [
  'Ahmedabad',
  'Bengaluru',
  'Bhopal',
  'Bhubaneswar',
  'Chandigarh',
  'Chennai',
  'Coimbatore',
  'Delhi',
  'Faridabad',
  'Ghaziabad',
  'Gurugram',
  'Guwahati',
  'Hyderabad',
  'Indore',
  'Jaipur',
  'Jamshedpur',
  'Jodhpur',
  'Kanpur',
  'Kochi',
  'Kolkata',
  'Lucknow',
  'Ludhiana',
  'Madurai',
  'Mumbai',
  'Nagpur',
  'Nashik',
  'Noida',
  'Patna',
  'Pune',
  'Raipur',
  'Rajkot',
  'Surat',
  'Vadodara',
  'Visakhapatnam',
];

export const COUNTRIES: string[] = [
  'India',
  'Australia',
  'Bahrain',
  'Bangladesh',
  'Belgium',
  'Brazil',
  'Canada',
  'China',
  'Egypt',
  'France',
  'Germany',
  'Hong Kong',
  'Indonesia',
  'Israel',
  'Italy',
  'Japan',
  'Jordan',
  'Kenya',
  'Kuwait',
  'Malaysia',
  'Mexico',
  'Nepal',
  'Netherlands',
  'New Zealand',
  'Nigeria',
  'Oman',
  'Philippines',
  'Poland',
  'Qatar',
  'Russia',
  'Saudi Arabia',
  'Singapore',
  'South Africa',
  'South Korea',
  'Spain',
  'Sri Lanka',
  'Sweden',
  'Switzerland',
  'Taiwan',
  'Tanzania',
  'Thailand',
  'Turkey',
  'Uganda',
  'United Arab Emirates',
  'United Kingdom',
  'United States',
  'Vietnam',
];

export const SOURCING_CATEGORIES: SourcingCategory[] = [
  {
    id: 'farm-produce',
    slug: 'farm-produce',
    name: 'Farm produce',
    shortName: 'Farm Produce',
    summary:
      'Bulk sourcing coordination for graded grains, pulses, spices, and agricultural commodities tailored to buyer specifications.',
    image: '/src/assets/images/cat_farm_produce_1798036521192.jpg',
    imageAlt: 'Sorted grains, pulses, and whole spices in burlap sacks and sample trays',
    itemExamples: [
      'Whole grains and cereals',
      'Pulses and lentils',
      'Whole spices and oilseeds',
      'Seasonal fresh produce',
    ],
    quoteChecklist: [
      'Produce name and variety',
      'Grade, moisture, or size requirement',
      'Required packing type and bag weight',
      'Quantity, frequency, and delivery city',
    ],
    primaryItemKey: 'produce',
    builderFields: [
      { key: 'produce', label: 'Produce', placeholder: 'e.g. Chana dal, Basmati rice, Turmeric', type: 'text', required: true },
      { key: 'variety', label: 'Variety', placeholder: 'Optional variety or origin', type: 'text' },
      { key: 'gradeSize', label: 'Grade or size', placeholder: 'e.g. Sortex clean, bold size', type: 'text' },
      { key: 'packing', label: 'Packing', placeholder: 'e.g. 25 kg PP bag, 50 kg jute', type: 'text' },
    ],
  },
  {
    id: 'cnc-vmc',
    slug: 'cnc-vmc-machining',
    name: 'CNC and VMC machining jobs',
    shortName: 'CNC / VMC',
    summary:
      'Custom turning and milling requirements matched with machine shops based on process, material, and drawing readiness.',
    image: '/src/assets/images/cat_cnc_vmc_1798036520811.jpg',
    imageAlt: 'Precision CNC turned shafts and VMC milled metal housings on an inspection table',
    itemExamples: [
      'CNC turned shafts, bushes, and fittings',
      'VMC milled housings, brackets, and plates',
      'Prototype and repeat batch machining jobs',
      'Surface-finished engineered metal parts',
    ],
    quoteChecklist: [
      'Process: CNC turning, VMC milling, or both',
      'Material grade and surface finish',
      'Tolerance requirement (share drawing via WhatsApp/email after submitting)',
      'Order quantity and repeat frequency',
    ],
    primaryItemKey: 'itemName',
    builderFields: [
      { key: 'itemName', label: 'Part / job name', placeholder: 'e.g. Mounting bracket, stepped shaft', type: 'text', required: true },
      { key: 'process', label: 'Process', type: 'select', options: ['CNC turning', 'VMC milling', 'Both'] },
      { key: 'material', label: 'Material', placeholder: 'e.g. Aluminium 6061, SS 304, MS', type: 'text' },
      { key: 'tolerance', label: 'Tolerance', placeholder: 'Optional, or state per drawing', type: 'text' },
      { key: 'surfaceFinish', label: 'Surface finish', placeholder: 'e.g. Anodized, zinc plated, as-machined', type: 'text' },
      { key: 'drawingAvailable', label: 'Drawing available', type: 'select', options: ['Yes', 'No'] },
    ],
  },
  {
    id: 'packaging',
    slug: 'packaging',
    name: 'Packaging',
    shortName: 'Packaging',
    summary:
      'Industrial and retail packaging sourcing covering corrugated boxes, protective inserts, mailers, and printed cartons.',
    image: '/src/assets/images/cat_packaging_1798036521054.jpg',
    imageAlt: 'Corrugated shipping cartons, kraft mailers, and moulded pulp inserts',
    itemExamples: [
      'Corrugated shipping cartons',
      'Kraft mailers and mono cartons',
      'Moulded pulp and protective inserts',
      'Flexible or industrial wrapping materials',
    ],
    quoteChecklist: [
      'Packaging type and intended product',
      'Material / board spec (ply or GSM if known)',
      'Internal or external dimensions (L × W × H)',
      'Printing requirement and quantity',
    ],
    primaryItemKey: 'type',
    builderFields: [
      { key: 'type', label: 'Type', placeholder: 'e.g. Corrugated box, mono carton, pouch', type: 'text', required: true },
      { key: 'material', label: 'Material', placeholder: 'e.g. 5-ply kraft, duplex board, BOPP', type: 'text' },
      { key: 'dimensions', label: 'Dimensions', placeholder: 'e.g. 300 x 200 x 150 mm', type: 'text' },
      { key: 'printing', label: 'Printing', placeholder: 'e.g. Unprinted, 2-colour flexo, offset', type: 'text' },
    ],
  },
  {
    id: 'polymers',
    slug: 'polymers',
    name: 'Polymers',
    shortName: 'Polymers',
    summary:
      'Polymer resins, compounds, and moulded plastic components aligned to buyer grade, form factor, and application.',
    image: '/src/assets/images/cat_polymers_1798036521874.jpg',
    imageAlt: 'Translucent, charcoal, and pine-teal polymer resin granules and moulded components',
    itemExamples: [
      'Commodity and engineering polymer granules',
      'Masterbatches and compounds',
      'Injection-moulded plastic parts',
      'Industrial sheets, rods, or profiles',
    ],
    quoteChecklist: [
      'Polymer family or moulded product name',
      'Specific grade or melt-flow reference',
      'Physical form (granules, sheet, finished part)',
      'End application and monthly demand',
    ],
    primaryItemKey: 'polymer',
    builderFields: [
      { key: 'polymer', label: 'Polymer or product', placeholder: 'e.g. PP, HDPE, ABS, nylon housing', type: 'text', required: true },
      { key: 'grade', label: 'Grade', placeholder: 'Optional grade or MFI', type: 'text' },
      { key: 'form', label: 'Form', placeholder: 'e.g. Granules, powder, moulded part, sheet', type: 'text' },
      { key: 'application', label: 'Application', placeholder: 'e.g. Injection moulding, blow film, industrial cover', type: 'text' },
    ],
  },
  {
    id: 'electronics',
    slug: 'electronics',
    name: 'Electronics',
    shortName: 'Electronics',
    summary:
      'Component sourcing and PCB assembly coordination matched to part numbers, brand preferences, and BOM requirements.',
    image: '/src/assets/images/cat_electronics_1798036521179.jpg',
    imageAlt: 'Printed circuit board assemblies with gold connectors and SMD components',
    itemExamples: [
      'Bare PCBs and PCB assemblies',
      'Active and passive SMD/through-hole components',
      'Connectors, headers, and harnesses',
      'Embedded modules and display sub-assemblies',
    ],
    quoteChecklist: [
      'Component or assembly description',
      'Manufacturer part number (MPN) if available',
      'Preferred make or acceptable equivalent',
      'Whether a BOM is ready (share via WhatsApp/email after submit)',
    ],
    primaryItemKey: 'component',
    builderFields: [
      { key: 'component', label: 'Component or assembly', placeholder: 'e.g. PCB assembly, SMD capacitor, connector', type: 'text', required: true },
      { key: 'partNumber', label: 'Part number', placeholder: 'Optional MPN', type: 'text' },
      { key: 'makePreference', label: 'Make preference', placeholder: 'e.g. Any equivalent or specific make', type: 'text' },
      { key: 'bomAvailable', label: 'BOM available', type: 'select', options: ['Yes', 'No'] },
    ],
  },
  {
    id: 'electrical-components',
    slug: 'electrical-components',
    name: 'Electrical components',
    shortName: 'Electrical',
    summary:
      'Industrial switchgear, cabling, terminals, and panel hardware sourced around rating, make preference, and standards.',
    image: '/src/assets/images/cat_electrical_mcb_1798037151712.jpg',
    imageAlt: 'Open industrial electrical control box enclosure fitted with DIN-rail MCB circuit breakers, contactors, and terminal blocks',
    itemExamples: [
      'Switchgear, MCBs, MCCBs, and relays',
      'Control boxes and panel enclosures',
      'Power and control cables, lugs, and glands',
      'Terminal blocks, DIN rails, and panel hardware',
    ],
    quoteChecklist: [
      'Item description and electrical rating',
      'Preferred brand or approved make list',
      'Required standard (e.g. IS / IEC if applicable)',
      'Order quantity and delivery schedule',
    ],
    primaryItemKey: 'item',
    builderFields: [
      { key: 'item', label: 'Item', placeholder: 'e.g. Contactor, MCB, control box, terminal block', type: 'text', required: true },
      { key: 'rating', label: 'Rating', placeholder: 'e.g. 24V DC, 32A, 415V AC', type: 'text' },
      { key: 'makePreference', label: 'Make preference', placeholder: 'Optional preferred brand(s)', type: 'text' },
      { key: 'standard', label: 'Required standard', placeholder: 'e.g. IS / IEC / UL (if required)', type: 'text' },
    ],
  },
  {
    id: 'textiles',
    slug: 'textiles',
    name: 'Textiles',
    shortName: 'Textiles',
    summary:
      'Bulk yarns, threads, cotton, fabrics, and stitched industrial or commercial textile goods matched by GSM and blend.',
    image: '/src/assets/images/cat_textiles_yarn_1798037151179.jpg',
    imageAlt: 'Natural raw cotton bolls alongside cotton yarn cones and twisted industrial thread spools in ivory, charcoal, and pine-teal',
    itemExamples: [
      'Cotton yarns and twisted sewing threads',
      'Raw cotton and blended fibre lots',
      'Greige and dyed woven or knitted fabrics',
      'Industrial textiles, webbing, and stitched goods',
    ],
    quoteChecklist: [
      'Yarn, thread, cotton, or fabric specification',
      'Fibre composition / blend ratio or count',
      'GSM, ply, width, or garment sizing',
      'Colour requirement and repeat volume',
    ],
    primaryItemKey: 'fabric',
    builderFields: [
      { key: 'fabric', label: 'Fabric or product', placeholder: 'e.g. Cotton yarn, sewing thread, raw cotton, twill', type: 'text', required: true },
      { key: 'composition', label: 'Composition', placeholder: 'e.g. 100% cotton, 65/35 PC blend', type: 'text' },
      { key: 'gsm', label: 'GSM', placeholder: 'e.g. 180 GSM or yarn count', type: 'text' },
      { key: 'colourSize', label: 'Colour or size', placeholder: 'e.g. Raw white / Navy / cone weight', type: 'text' },
    ],
  },
];

export const PROCESS_STEPS = [
  {
    number: '01',
    title: 'Requirement',
    description:
      'Share your category, item specs, quantity, frequency, and delivery city using the quick enquiry form or 5-step builder.',
  },
  {
    number: '02',
    title: 'Supplier matching',
    description:
      'We review your specification sheet and connect your requirement with relevant suppliers from our network.',
  },
  {
    number: '03',
    title: 'Samples or first article',
    description:
      'Where applicable, buyers can request physical samples or a first-article review before committing to bulk runs.',
  },
  {
    number: '04',
    title: 'Quality check',
    description:
      'Inspection scope and acceptance criteria are aligned with the buyer specification prior to dispatch.',
  },
  {
    number: '05',
    title: 'Dispatch',
    description:
      'Coordinated packing and dispatch tracking to your delivery location.',
  },
];

export const WHY_US_POINTS = [
  {
    number: '01',
    title: 'Seven core categories under one roof',
    description:
      'Avoid juggling separate contacts when buying farm produce, machined parts, packaging, polymers, electronics, electrical hardware, and textiles.',
  },
  {
    number: '02',
    title: 'Specification-first RFQs',
    description:
      'Our structured Requirement Builder captures the exact technical inputs suppliers need before responding—cutting back-and-forth delays.',
  },
  {
    number: '03',
    title: 'Zero published guesswork',
    description:
      'We never list arbitrary prices or unverified claims. Every enquiry is handled directly against your real specifications and volumes.',
  },
  {
    number: '04',
    title: 'Direct buyer-to-desk coordination',
    description:
      'Drawings, BOMs, and spec sheets stay off public web forms and can be shared safely over WhatsApp or email after submitting your RFQ.',
  },
];

export const FAQ_ITEMS = [
  {
    question: 'Does Veersourcing manufacture or farm products directly?',
    answer:
      'No. Veersourcing is a B2B sourcing company that connects buyers with relevant farms, machine shops, manufacturers, and traders across seven categories.',
  },
  {
    question: 'Why are no prices or target-price fields shown on the website?',
    answer:
      'Requirements vary significantly by grade, material, quantity, packing, and delivery city. We collect specifications first so enquiries can be addressed accurately offline.',
  },
  {
    question: 'How do I share technical drawings, BOMs, or spec sheets?',
    answer:
      'Files are not uploaded through this website. After submitting your Requirement Builder or enquiry form, you receive direct options to share drawings or BOMs via WhatsApp or email (connect.veersourcing@gmail.com).',
  },
  {
    question: 'How quickly will I hear back after submitting an enquiry?',
    answer:
      'Our target is to get you connected within 24 hours. Urgent requirements can also be flagged via the WhatsApp option after completing the contact gate.',
  },
  {
    question: 'How can suppliers apply to be listed with Veersourcing?',
    answer:
      'Click "Become a supplier" anywhere on the site to submit your business details, categories, products or machines, optional monthly capacity, and optional GSTIN.',
  },
  {
    question: 'Which locations can submit enquiries?',
    answer:
      'Veersourcing operates online with presence in Pune and Kolhapur, Maharashtra, India. Buyers and suppliers across India and abroad can submit requirements by selecting their country and optionally adding their city or area.',
  },
];

export const UNITS = ['pcs', 'kg', 'MT', 'litres', 'meters', 'rolls', 'boxes', 'sets', 'lots'];
export const FREQUENCIES = ['One-time', 'Monthly', 'Annual contract'];

export const INITIAL_PROJECTS: ProjectItem[] = [];
