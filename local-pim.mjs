// Standalone local PIM store replacing UnoPim + Dynamics.
// Lazily seeds data/pim-store.json from dynamics/mapping.json + Zeus sample catalogue on first API call.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const STORE_FILE = fileURLToPath(new URL('./data/pim-store.json', import.meta.url));
const MAPPING_FILE = fileURLToPath(new URL('./dynamics/mapping.json', import.meta.url));

const GROUPS = [
  ['general', 'General'],
  ['zeus_classification', 'Classification'],
  ['zeus_supplier', 'Supplier & buying'],
  ['logistics', 'Logistics'],
  ['zeus_packaging', 'Packaging'],
  ['zeus_compliance', 'Compliance & certification'],
  ['sustainability', 'Sustainability'],
  ['zeus_trade', 'Trade & customs'],
  ['zeus_cost', 'Cost & stock levels'],
  ['zeus_documents', 'Documents'],
  ['zeus_web', 'Web shop (Agora)'],
  ['media', 'Media'],
];

const CHANNELS = [
  { code: 'ecommerce', labels: { en_US: 'Online Store', fr_FR: 'Boutique en ligne', de_DE: 'Onlineshop' }, locales: ['en_US', 'fr_FR', 'de_DE'], currencies: ['EUR', 'GBP'] },
  { code: 'default', labels: { en_US: 'Default / ERP' }, locales: ['en_US'], currencies: ['EUR'] },
];

const LOOKUP_OPTIONS = {
  zeusentity: [
    { code: 'r_uk', label: 'Zeus Packaging (UK)' },
    { code: 'r_ie', label: 'Zeus Packaging (IE)' },
    { code: 'r_food', label: 'Zeus Foodservice Ltd' },
    { code: 'r_swan', label: 'Swan Packaging' },
  ],
  salesperson: [
    { code: 'r_barbara', label: 'Barbara Concannon' },
    { code: 'r_dermot', label: 'Dermot Byrne' },
    { code: 'r_claire', label: "Claire O'Brien" },
    { code: 'r_liam', label: 'Liam Murphy' },
    { code: 'r_sarah', label: 'Sarah Walsh' },
    { code: 'r_conor', label: 'Conor Doyle' },
  ],
  countryoforigin: [
    { code: 'r_ie', label: 'Ireland' },
    { code: 'r_gb', label: 'United Kingdom' },
    { code: 'r_de', label: 'Germany' },
    { code: 'r_pl', label: 'Poland' },
    { code: 'r_nl', label: 'Netherlands' },
    { code: 'r_it', label: 'Italy' },
    { code: 'r_es', label: 'Spain' },
    { code: 'r_cn', label: 'China' },
    { code: 'r_in', label: 'India' },
    { code: 'r_pt', label: 'Portugal' },
    { code: 'r_se', label: 'Sweden' },
    { code: 'r_fi', label: 'Finland' },
    { code: 'r_fr', label: 'France' },
  ],
  erpbaseumshortdescription: [
    { code: 'r_case', label: 'Case' },
    { code: 'r_pack', label: 'Pack' },
    { code: 'r_each', label: 'Each' },
    { code: 'r_box', label: 'Box' },
    { code: 'r_roll', label: 'Roll' },
    { code: 'r_pallet', label: 'Pallet' },
    { code: 'r_sleeve', label: 'Sleeve' },
  ],
  materialtype: [
    { code: 'r_paperboard', label: 'Virgin Paperboard' },
    { code: 'r_kraft', label: 'Unbleached Kraft Paper' },
    { code: 'r_kraft_dup', label: 'Unbleached Kraft Paper' },
    { code: 'r_corrugated', label: 'Corrugated Cardboard' },
    { code: 'r_pp', label: 'Polypropylene (PP)' },
    { code: 'r_rpet', label: 'Recycled PET (rPET)' },
    { code: 'r_bagasse', label: 'Sugarcane Bagasse' },
    { code: 'r_pla', label: 'PLA Compostable Bioplastic' },
    { code: 'r_bamboo', label: 'FSC Bamboo' },
    { code: 'r_alu', label: 'Aluminium Foil' },
    { code: 'r_lldpe', label: 'LLDPE Stretch Film' },
    { code: 'r_steel', label: 'Powder-Coated Steel' },
    { code: 'r_nitrile', label: 'Nitrile Rubber' },
    { code: 'r_unused_sample', label: 'Legacy PVC (Unused)' },
  ],
  application: [
    { code: 'r_hot_bev', label: 'Hot Beverages & Takeaway' },
    { code: 'r_cold_food', label: 'Cold Food & Salad Prep' },
    { code: 'r_hot_food', label: 'Hot Food Delivery' },
    { code: 'r_pallet_wrap', label: 'Pallet Stabilisation & Transit' },
    { code: 'r_carton_seal', label: 'Carton Sealing & Dispatch' },
    { code: 'r_washroom', label: 'Washroom & Hygiene Dispensing' },
    { code: 'r_agricultural', label: 'Silage & Agricultural Baling' },
    { code: 'r_ppe_clean', label: 'Cleaning & PPE Protection' },
  ],
  category: [
    { code: 'r_cat_cups', label: 'Cups & Lids' },
    { code: 'r_cat_containers', label: 'Food Containers' },
    { code: 'r_cat_bags', label: 'Carrier & Counter Bags' },
    { code: 'r_cat_tapes', label: 'Packaging Tapes' },
    { code: 'r_cat_films', label: 'Stretch & Shrink Films' },
    { code: 'r_cat_tissues', label: 'Paper Towels & Tissues' },
    { code: 'r_cat_dispensers', label: 'Washroom Dispensers' },
    { code: 'r_cat_cutlery', label: 'Eco Cutlery' },
  ],
  zeus_category: [
    { code: 'r_zcat_catering', label: 'Catering Disposables' },
    { code: 'r_zcat_industrial', label: 'Industrial Transit' },
    { code: 'r_zcat_hygiene', label: 'Janitorial & Hygiene' },
    { code: 'r_zcat_agri', label: 'Agri Packaging' },
  ],
  productcategory: [
    { code: 'r_pc_food', label: 'Foodservice' },
    { code: 'r_pc_ind', label: 'Industrial' },
    { code: 'r_pc_hyg', label: 'Hygiene' },
    { code: 'r_pc_agri', label: 'Agri' },
  ],
  productgroup: [
    { code: 'r_pg_cups', label: 'Hot & Cold Cups' },
    { code: 'r_pg_boxes', label: 'Meal Boxes & Trays' },
    { code: 'r_pg_film', label: 'Pallet Wrap & Film' },
    { code: 'r_pg_tape', label: 'Adhesive Tapes' },
    { code: 'r_pg_tissue', label: 'Washroom Systems' },
  ],
  productsubgroup: [
    { code: 'r_psg_dw', label: 'Double Wall Ripple Cups' },
    { code: 'r_psg_sw', label: 'Single Wall Cups' },
    { code: 'r_psg_hinged', label: 'Hinged Clamshells' },
    { code: 'r_psg_machine', label: 'Machine Stretch Film' },
    { code: 'r_psg_hand', label: 'Hand Stretch Film' },
    { code: 'r_psg_disp', label: 'Wall Dispensers' },
  ],
  portoforigin: [
    { code: 'r_port_dub', label: 'Dublin Port' },
    { code: 'r_port_rtm', label: 'Rotterdam' },
    { code: 'r_port_fx', label: 'Felixstowe' },
    { code: 'r_port_ham', label: 'Hamburg' },
    { code: 'r_port_gda', label: 'Gdansk' },
    { code: 'r_port_sha', label: 'Shanghai' },
    { code: 'r_port_nbo', label: 'Ningbo' },
  ],
  factorylocation: [
    { code: 'r_fac_uk', label: 'Belfast / UK Mill' },
    { code: 'r_fac_pl', label: 'Warsaw Converting Plant' },
    { code: 'r_fac_de', label: 'Bremen Paper Mill' },
    { code: 'r_fac_cn', label: 'Zhejiang Moulded Fibre Plant' },
    { code: 'r_fac_it', label: 'Milan Film Extrusion' },
  ],
  intrastatcommcode: [
    { code: 'r_hs_4823', label: '4823691000 — Paper & board trays, dishes, plates and cups' },
    { code: 'r_hs_4819', label: '4819100000 — Cartons, boxes and cases of corrugated paper' },
    { code: 'r_hs_3920', label: '3920102800 — Polyethylene film and stretch wrap' },
    { code: 'r_hs_3919', label: '3919108090 — Self-adhesive tape in rolls' },
    { code: 'r_hs_4818', label: '4818209100 — Hand towels and washroom tissue rolls' },
    { code: 'r_hs_7324', label: '7324900090 — Sanitary ware and metal dispensers' },
  ],
};

function buildCategories() {
  const cat = (code, parent, name) => ({ code, parent, additional_data: { locale_specific: { en_US: { name } } } });
  return [
    cat('root', null, 'Root'),
    cat('zeus', 'root', 'Zeus Catalogue'),

    cat('z0_retail_5b03d5', 'zeus', 'Retail & Foodservice'),
    cat('z1_food_92e819', 'z0_retail_5b03d5', 'Food'),
    cat('z2_containers_689f23', 'z1_food_92e819', 'Containers & Bowls'),
    cat('z3_kraft_bowls', 'z2_containers_689f23', 'Kraft Salad Bowls'),
    cat('z3_bagasse_clamshells', 'z2_containers_689f23', 'Bagasse Clamshells'),
    cat('z2_beverages_669f23', 'z1_food_92e819', 'Beverage Cups & Lids'),
    cat('z3_ripple_cups', 'z2_beverages_669f23', 'Double-Wall Ripple Cups'),
    cat('z3_cold_cups', 'z2_beverages_669f23', 'Clear rPET Cold Cups'),
    cat('z2_bags_649f23', 'z1_food_92e819', 'Bags & Wraps'),
    cat('z3_kraft_carrier', 'z2_bags_649f23', 'Twisted Handle Carrier Bags'),
    cat('z2_cutlery_6a9f23', 'z1_food_92e819', 'Cutlery & Stirrers'),
    cat('z2_napkins_709f23', 'z1_food_92e819', 'Napkins & Tableware'),

    cat('z1_hygiene_94e819', 'z0_retail_5b03d5', 'Hygiene & Janitorial'),
    cat('z2_tissues_849f23', 'z1_hygiene_94e819', 'Tissues & Towels'),
    cat('z3_centrefeed', 'z2_tissues_849f23', 'Centrefeed Blue & White Rolls'),
    cat('z2_dispensers', 'z1_hygiene_94e819', 'Washroom Dispensers'),
    cat('z3_steel_dispensers', 'z2_dispensers', 'Stainless & Powder-Coated Dispensers'),
    cat('z2_ppe_809f23', 'z1_hygiene_94e819', 'Gloves & PPE'),
    cat('z2_waste_disposal_829f23', 'z1_hygiene_94e819', 'Refuse & Waste Sacks'),

    cat('z0_industrial_5c6bb0', 'zeus', 'Industrial'),
    cat('z1_protective_packaging_4a4fb9', 'z0_industrial_5c6bb0', 'Protective Packaging'),
    cat('z2_film_3ee88d', 'z1_protective_packaging_4a4fb9', 'Stretch & Pallet Film'),
    cat('z3_machine_stretch', 'z2_film_3ee88d', 'Machine Stretch Film'),
    cat('z3_hand_stretch', 'z2_film_3ee88d', 'Hand Stretch Film'),
    cat('z2_honeycomb_d7561a', 'z1_protective_packaging_4a4fb9', 'Paper Void Fill & Honeycomb'),
    cat('z1_adhesive_packaging_d417cd', 'z0_industrial_5c6bb0', 'Adhesive Packaging'),
    cat('z2_tape_08b5c6', 'z1_adhesive_packaging_d417cd', 'Carton Sealing Tapes'),
    cat('z3_paper_tape', 'z2_tape_08b5c6', 'Eco Kraft Paper Tape'),
    cat('z2_label_a026ad', 'z1_adhesive_packaging_d417cd', 'Thermal & Shipping Labels'),
    cat('z1_paper_industrial_packaging_c4b848', 'z0_industrial_5c6bb0', 'Paper & Corrugated'),
    cat('z2_corrugate_ebcea4', 'z1_paper_industrial_packaging_c4b848', 'Corrugated Cartons'),

    cat('z0_agri_68cd4a', 'zeus', 'Agri'),
    cat('z1_wrap_03bf07', 'z0_agri_68cd4a', 'Silage Wrap & Net'),
    cat('z2_film_bfbaa3', 'z1_wrap_03bf07', 'Silage Bale Wrap'),
    cat('z2_net_14a80e', 'z1_wrap_03bf07', 'Round Bale Netwrap'),
    cat('z2_twine_2c3849', 'z1_wrap_03bf07', 'Baler Twine'),

    cat('z0_other_subsidiaries_960df5', 'zeus', 'Other Subsidiaries'),
    cat('z1_machinery_automation_6a6742', 'z0_other_subsidiaries_960df5', 'Machinery & Automation'),
    cat('z2_packaging_machine_f0eccd', 'z1_machinery_automation_6a6742', 'Case Erectors & Wrappers'),
  ];
}

function buildSchema() {
  const mapping = JSON.parse(readFileSync(MAPPING_FILE, 'utf8'));
  const standardAttrs = [
    { code: 'sku', type: 'text', is_required: true, value_per_channel: false, value_per_locale: false, labels: { en_US: 'Stock code' } },
    { code: 'name', type: 'text', is_required: true, value_per_channel: true, value_per_locale: true, labels: { en_US: 'Stock short description' } },
    { code: 'short_description', type: 'textarea', is_required: false, value_per_channel: true, value_per_locale: true, labels: { en_US: 'Stock long description' } },
    { code: 'description', type: 'textarea', is_required: false, enable_wysiwyg: true, value_per_channel: true, value_per_locale: true, labels: { en_US: 'Product description' } },
    { code: 'url_key', type: 'text', is_required: false, value_per_channel: true, value_per_locale: true, labels: { en_US: 'URL key' } },
    { code: 'meta_title', type: 'text', is_required: false, value_per_channel: true, value_per_locale: true, labels: { en_US: 'Meta title' } },
    { code: 'meta_description', type: 'textarea', is_required: false, value_per_channel: true, value_per_locale: true, labels: { en_US: 'Meta description' } },
    { code: 'image', type: 'image', is_required: false, value_per_channel: false, value_per_locale: false, labels: { en_US: 'Primary image' } },
  ];

  const byGroup = new Map(GROUPS.map(([code]) => [code, []]));
  byGroup.get('general').push('sku', 'name', 'short_description', 'description');
  byGroup.get('zeus_web').push('url_key', 'meta_title', 'meta_description');
  byGroup.get('media').push('image');

  const attributes = [...standardAttrs];
  const options = {};
  const seenCodes = new Set(standardAttrs.map((a) => a.code));

  for (const f of mapping.fields) {
    if (!f.type || f.kind === 'standard' || f.kind === 'category') continue;
    if (seenCodes.has(f.code)) continue;
    seenCodes.add(f.code);
    const scoped = f.kind === 'standard' || /^web_/.test(f.code) && f.type === 'textarea';
    attributes.push({
      code: f.code,
      type: f.type,
      is_required: ['sku', 'name'].includes(f.code),
      enable_wysiwyg: !!f.wysiwyg,
      validation: f.validation ?? null,
      value_per_channel: scoped,
      value_per_locale: scoped,
      labels: { en_US: f.label || f.code },
    });
    const grp = byGroup.has(f.group) ? f.group : 'general';
    byGroup.get(grp).push(f.code);

    if (['select', 'multiselect', 'checkbox'].includes(f.type)) {
      const list = f.options
        ? f.options.map((o, i) => ({ code: o.code, sort_order: i + 1, labels: { en_US: o.label } }))
        : (LOOKUP_OPTIONS[f.code] ?? [
            { code: `r_${f.code}_1`, label: `${f.label} — Standard` },
            { code: `r_${f.code}_2`, label: `${f.label} — Heavy Duty` },
            { code: `r_${f.code}_3`, label: `${f.label} — Eco` },
          ]).map((o, i) => ({ code: o.code, sort_order: i + 1, labels: { en_US: o.label } }));
      options[f.code] = list;
    }
  }

  const attributeGroups = GROUPS.map(([code, label], idx) => ({ code, position: idx + 1, labels: { en_US: label } }));
  const families = [
    {
      code: 'zeus_product',
      labels: { en_US: 'Zeus product' },
      attribute_groups: GROUPS.map(([code], idx) => ({
        code,
        position: idx + 1,
        custom_attributes: (byGroup.get(code) ?? []).map((c, pos) => ({ code: c, position: pos + 1 })),
      })),
    },
    {
      code: 'default',
      labels: { en_US: 'Default' },
      attribute_groups: [
        { code: 'general', position: 1, custom_attributes: ['sku', 'name', 'short_description', 'description'].map((c, pos) => ({ code: c, position: pos + 1 })) },
      ],
    },
  ];
  return { attributes, attributeGroups, families, channels: CHANNELS, options };
}

function buildSeedProducts() {
  const sample = [
    {
      sku: '35STD50',
      status: true,
      category: 'z3_steel_dispensers',
      entity: 'r_uk',
      buyer: 'r_barbara',
      supplier: 'Polpack Industrial',
      supplierCode: 'PP-DISP-50',
      stage: 'buyer_reviewing',
      rev: '3',
      revReason: 'Updated mounting bracket dimensions from supplier spec',
      brand: 'Modular',
      color: 'White',
      material: 'r_steel',
      app: 'r_washroom',
      origin: 'r_gb',
      barcode: '4006381333931',
      l: '260', w: '130', h: '500',
      net: '2.4', gross: '2.8', vol: '0.017',
      caseQty: '1', palletType: 'euro', palletQty: '48', lead: '14', unit: 'Each', fsc: 'false', webOpen: 'false',
      name: 'Steel centrefeed & jumbo dispenser with legs, 50cm',
      shortDesc: 'Modular White Steel centrefeed & jumbo dispenser with legs, 50cm',
      desc: '<p>Heavy-duty powder-coated steel washroom and food-prep dispenser mounted on 50cm freestanding legs for hygiene zones where wall drilling is not permitted.</p><p>Lockable front cover with viewing window and serrated tear bar suitable for industrial wiping rolls and centrefeed paper.</p>',
      certs: ['iso', 'sedex'],
      updated: '2026-11-08T10:15:00Z',
    },
    {
      sku: 'ZP007114',
      status: true,
      category: 'z3_ripple_cups',
      entity: 'r_ie',
      buyer: 'r_barbara',
      supplier: 'Huhtamaki Foodservice',
      supplierCode: 'HUH-12DW-KFT',
      stage: 'erp_upload',
      rev: '4',
      revReason: 'Confirmed FSC Mix Credit chain of custody certificate',
      brand: 'Agora',
      color: 'Kraft',
      capacity: '12oz / 340ml',
      material: 'r_paperboard',
      app: 'r_hot_bev',
      origin: 'r_gb',
      barcode: '5012345678900',
      l: '90', w: '90', h: '110',
      net: '6.8', gross: '7.5', vol: '0.042',
      caseQty: '500', palletType: 'standard', palletQty: '24', lead: '10', unit: 'Case', fsc: 'true', webOpen: 'true',
      name: '12oz Double-Wall Ripple Kraft Hot Cup',
      shortDesc: 'Agora 12oz / 340ml Kraft 12oz Double-Wall Ripple Kraft Hot Cup',
      desc: '<p>Insulated triple-layer ripple-wall hot beverage cup manufactured from FSC-certified virgin paperboard with aqueous dispersion barrier lining.</p><p>No separate cup sleeve required. Compatible with 90mm compostable CPLA and fibre sip lids.</p>',
      certs: ['fsc', 'brc', 'iso'],
      updated: '2026-11-09T14:22:00Z',
    },
    {
      sku: 'ZP007115',
      status: true,
      category: 'z3_ripple_cups',
      entity: 'r_ie',
      buyer: 'r_barbara',
      supplier: 'Huhtamaki Foodservice',
      supplierCode: 'HUH-08DW-BLK',
      stage: 'qa_reviewing',
      rev: '2',
      revReason: 'Added pallet gross weight and updated carton barcode',
      brand: 'Agora',
      color: 'Matte Black',
      capacity: '8oz / 230ml',
      material: 'r_paperboard',
      app: 'r_hot_bev',
      origin: 'r_gb',
      barcode: '5012345678917',
      l: '80', w: '80', h: '92',
      net: '5.2', gross: '5.9', vol: '0.036',
      caseQty: '500', palletType: 'standard', palletQty: '30', lead: '10', unit: 'Case', fsc: 'true', webOpen: 'true',
      name: '8oz Double-Wall Ripple Black Hot Cup',
      shortDesc: 'Agora 8oz / 230ml Matte Black 8oz Double-Wall Ripple Black Hot Cup',
      desc: '<p>8oz double-wall ripple coffee cup in matte black finish, designed for espresso, flat white, and takeaway hot drinks without heat transfer to hands.</p><p>Manufactured under BRCGS Packaging Materials AA+ certification with full food-contact compliance.</p>',
      certs: ['fsc', 'brc'],
      updated: '2026-11-09T09:40:00Z',
    },
    {
      sku: '120454',
      status: false,
      category: 'z3_bagasse_clamshells',
      entity: 'r_uk',
      buyer: 'r_claire',
      supplier: 'Vegware Ltd',
      supplierCode: 'VW-BC75',
      stage: 'submitted',
      rev: '1',
      revReason: 'Initial supplier stock registration',
      brand: 'Vegware',
      color: 'Natural',
      capacity: '7x5 inch',
      material: 'r_bagasse',
      app: 'r_hot_food',
      origin: 'r_cn',
      barcode: '4006381333932', // intentionally invalid GTIN check digit for demo Checks drawer
      l: '185', w: '135', h: '70',
      net: '9.1', gross: '10.0', vol: '0.055',
      caseQty: '500', palletType: 'euro', palletQty: '20', lead: '28', unit: 'Case', fsc: 'false', webOpen: 'true',
      name: '7x5" Bagasse Hinged Burger & Food Clamshell Box',
      shortDesc: 'Vegware 7x5 inch Natural 7x5" Bagasse Hinged Burger & Food Clamshell Box',
      desc: '<p>Compostable moulded sugarcane bagasse hinged takeaway container, PFAS-free and suitable for hot or chilled street food.</p>',
      certs: ['brc', 'pfas'],
      updated: '2026-11-07T16:05:00Z',
    },
    {
      sku: '139299',
      status: false,
      category: 'z3_kraft_bowls',
      entity: 'r_food',
      buyer: 'r_dermot',
      supplier: 'Sabert Europe',
      supplierCode: 'SAB-KPB-750',
      stage: 'draft',
      rev: '1',
      revReason: '',
      brand: 'BePulp',
      color: 'Kraft',
      capacity: '750ml',
      material: 'r_kraft',
      app: 'r_cold_food',
      origin: 'r_pl',
      barcode: '',
      l: '150', w: '150', h: '65',
      net: '4.6', gross: '5.1', vol: '0.038',
      caseQty: '300', palletType: 'not_applicable', palletQty: '', lead: '12', unit: 'Case', fsc: 'true', webOpen: 'true',
      name: '750ml Kraft Paper Salad Bowl (Base Only)',
      shortDesc: 'BePulp 750ml Kraft 750ml Kraft Paper Salad Bowl',
      desc: '<p>750ml round kraft paper salad bowl with grease-resistant lining.</p>',
      certs: ['fsc', 'ppwr'],
      updated: '2026-11-06T11:30:00Z',
    },
    {
      sku: 'IND-SF-17M',
      status: true,
      category: 'z3_machine_stretch',
      entity: 'r_uk',
      buyer: 'r_liam',
      supplier: 'Polpack Industrial',
      supplierCode: 'POL-M500-17',
      stage: 'erp_upload',
      rev: '5',
      revReason: 'Updated 30% PCR recycled content documentation for UK PPT',
      brand: 'Zeus Stretch',
      color: 'Clear',
      thickness: '17mu',
      material: 'r_lldpe',
      app: 'r_pallet_wrap',
      origin: 'r_it',
      barcode: '96385074',
      l: '500', w: '180', h: '180',
      net: '16.2', gross: '17.0', vol: '0.016',
      caseQty: '1', palletType: 'euro', palletQty: '45', lead: '7', unit: 'Roll', fsc: 'false', webOpen: 'false',
      name: '500mm x 17mu Power Pre-Stretch Machine Film (30% PCR)',
      shortDesc: 'Zeus Stretch Clear 17mu 500mm x 17mu Power Pre-Stretch Machine Film (30% PCR)',
      desc: '<p>High-performance 17-micron cast LLDPE machine stretch film engineered for high-speed turntable and rotary arm pallet wrappers up to 250% pre-stretch.</p><p>Contains 30% post-consumer recycled polymer, compliant with UK Plastic Packaging Tax thresholds while maintaining puncture and tear resistance.</p>',
      certs: ['iso', 'ppwr'],
      updated: '2026-11-09T08:10:00Z',
    },
    {
      sku: 'IND-KT-4850',
      status: true,
      category: 'z3_paper_tape',
      entity: 'r_ie',
      buyer: 'r_sarah',
      supplier: 'Colpac Packaging',
      supplierCode: 'COL-KPT-48',
      stage: 'buyer_reviewing',
      rev: '2',
      revReason: 'Added natural rubber adhesive temperature range',
      brand: 'EcoSeal',
      color: 'Brown Kraft',
      thickness: '125gsm',
      material: 'r_kraft',
      app: 'r_carton_seal',
      origin: 'r_de',
      barcode: '036000291452',
      l: '48', w: '110', h: '110',
      net: '7.8', gross: '8.4', vol: '0.025',
      caseQty: '36', palletType: 'euro', palletQty: '60', lead: '5', unit: 'Case', fsc: 'true', webOpen: 'true',
      name: '48mm x 50m Self-Adhesive Kraft Paper Carton Tape',
      shortDesc: 'EcoSeal Brown Kraft 125gsm 48mm x 50m Self-Adhesive Kraft Paper Carton Tape',
      desc: '<p>Plastic-free self-adhesive kraft paper carton sealing tape coated with aggressive natural rubber solvent adhesive for instant bond to recycled corrugated board.</p><p>Fully kerbside recyclable together with cardboard cartons without tape removal.</p>',
      certs: ['fsc', 'iso'],
      updated: '2026-11-05T15:50:00Z',
    },
    {
      sku: 'HYG-CF-600',
      status: true,
      category: 'z3_centrefeed',
      entity: 'r_ie',
      buyer: 'r_conor',
      supplier: 'Duni Group',
      supplierCode: 'DUN-CF2P-B',
      stage: 'erp_upload',
      rev: '3',
      revReason: 'Verified food-contact wet-strength treatment',
      brand: 'Zeus Clean',
      color: 'Blue',
      material: 'r_paperboard',
      app: 'r_washroom',
      origin: 'r_se',
      barcode: '4006381333931',
      l: '195', w: '195', h: '185',
      net: '6.1', gross: '6.5', vol: '0.044',
      caseQty: '6', palletType: 'standard', palletQty: '40', lead: '7', unit: 'Pack', fsc: 'true', webOpen: 'true',
      name: '2-Ply Blue Embossed Centrefeed Wiper Rolls (6 x 150m)',
      shortDesc: 'Zeus Clean Blue 2-Ply Blue Embossed Centrefeed Wiper Rolls (6 x 150m)',
      desc: '<p>Food-safe 2-ply blue recycled tissue centrefeed rolls with high wet strength for commercial kitchens, food processing, and washroom hygiene stations.</p><p>Blue tint provides immediate visual traceability in HACCP food-preparation environments.</p>',
      certs: ['fsc', 'iso', 'brc'],
      updated: '2026-11-08T17:20:00Z',
    },
    {
      sku: 'AGR-SW-750',
      status: true,
      category: 'z2_film_bfbaa3',
      entity: 'r_swan',
      buyer: 'r_liam',
      supplier: 'Polpack Industrial',
      supplierCode: 'AGR-BL750-GRN',
      stage: 'qa_reviewing',
      rev: '2',
      revReason: 'UV-stabilisation 12-month warranty note added',
      brand: 'Koro Silage',
      color: 'Eco Green',
      thickness: '25mu',
      material: 'r_lldpe',
      app: 'r_agricultural',
      origin: 'r_de',
      barcode: '4006381333931',
      l: '750', w: '240', h: '240',
      net: '28.5', gross: '29.8', vol: '0.043',
      caseQty: '1', palletType: 'euro', palletQty: '40', lead: '14', unit: 'Roll', fsc: 'false', webOpen: 'false',
      name: '750mm x 1500m x 25mu 5-Layer UV Silage Bale Wrap',
      shortDesc: 'Koro Silage Eco Green 25mu 750mm x 1500m x 25mu 5-Layer UV Silage Bale Wrap',
      desc: '<p>Five-layer blown co-extruded agricultural silage film formulated for high puncture resistance and optimal oxygen barrier across round and square bales.</p><p>UV stabilised for 12 months outdoor storage in Northern European climates.</p>',
      certs: ['iso'],
      updated: '2026-11-04T12:00:00Z',
    },
    {
      sku: 'BAG-TW-2511',
      status: false,
      category: 'z3_kraft_carrier',
      entity: 'r_food',
      buyer: 'r_claire',
      supplier: 'Benders Paper',
      supplierCode: 'BND-TWK-M',
      stage: 'submitted',
      rev: '1',
      revReason: 'Supplier submitted packaging weights',
      brand: 'Agora',
      color: 'Brown Kraft',
      material: 'r_kraft',
      app: 'r_hot_food',
      origin: 'r_pl',
      barcode: '5012345678900',
      l: '250', w: '110', h: '310',
      net: '8.4', gross: '9.0', vol: '0.032',
      caseQty: '250', palletType: 'standard', palletQty: '36', lead: '14', unit: 'Case', fsc: 'true', webOpen: 'true',
      name: 'Medium Brown Kraft Twisted-Handle Takeaway Carrier Bag',
      shortDesc: 'Agora Brown Kraft Medium Brown Kraft Twisted-Handle Takeaway Carrier Bag',
      desc: '<p>90gsm FSC-certified brown kraft paper carrier bag with reinforced internal paper tape twisted handles, sized for takeaway meal boxes and retail orders.</p><p>100% recyclable and reusable with wide flat base gusset for upright packing.</p>',
      certs: ['fsc', 'sedex'],
      updated: '2026-11-09T11:45:00Z',
    },
    {
      sku: 'CUP-RPET-16',
      status: true,
      category: 'z3_cold_cups',
      entity: 'r_ie',
      buyer: 'r_barbara',
      supplier: 'Dart Container',
      supplierCode: 'DRT-RP16-CLR',
      stage: 'draft',
      rev: '1',
      revReason: '',
      brand: 'Agora',
      color: 'Crystal Clear',
      capacity: '16oz / 473ml',
      material: 'r_rpet',
      app: 'r_cold_food',
      origin: 'r_nl',
      barcode: '',
      l: '98', w: '98', h: '122',
      net: '11.0', gross: '12.1', vol: '0.068',
      caseQty: '1000', palletType: 'euro', palletQty: '20', lead: '10', unit: 'Case', fsc: 'false', webOpen: 'true',
      name: '16oz Crystal Clear 100% rPET Cold Smoothie Cup',
      shortDesc: 'Agora 16oz / 473ml Crystal Clear 16oz Crystal Clear 100% rPET Cold Smoothie Cup',
      desc: '<p>Crystal clear cold drinks cup made from 100% post-consumer recycled PET bottle flake, suitable for iced coffee, smoothies, and juices.</p><p>Crack-resistant rolled rim fits both flat strawless and dome lids.</p>',
      certs: ['brc', 'ppwr'],
      updated: '2026-11-03T09:15:00Z',
    },
    {
      sku: 'CUT-BMB-165',
      status: false,
      category: 'z2_cutlery_6a9f23',
      entity: 'r_food',
      buyer: 'r_dermot',
      supplier: 'Vegware Ltd',
      supplierCode: 'VW-BMB-FORK',
      stage: 'submitted',
      rev: '1',
      revReason: 'Awaiting QA food-contact migration report',
      brand: 'Vegware',
      color: 'Natural Bamboo',
      material: 'r_bamboo',
      app: 'r_hot_food',
      origin: 'r_cn',
      barcode: '4006381333931',
      l: '165', w: '28', h: '3',
      net: '4.0', gross: '4.5', vol: '0.014',
      caseQty: '1000', palletType: 'not_applicable', palletQty: '', lead: '21', unit: 'Case', fsc: 'true', webOpen: 'true',
      name: '165mm Unbleached FSC Bamboo Heavy-Duty Fork',
      shortDesc: 'Vegware Natural Bamboo 165mm Unbleached FSC Bamboo Heavy-Duty Fork',
      desc: '<p>Rigid splinter-free 165mm bamboo fork manufactured without bleaches, coatings, or adhesives for hot and cold takeaway catering.</p><p>Supplied in dispenser cartons of 10 x 100 units for back-of-house hygiene.</p>',
      certs: ['fsc', 'brc', 'pfas'],
      updated: '2026-11-08T13:10:00Z',
    },
  ];

  // Expand with 18 additional packaging products so paging, grouping, filtering, and master-data counts feel rich
  const extras = [
    ['ZP007116', '16oz Double-Wall Ripple Kraft Hot Cup', 'z3_ripple_cups', 'r_ie', 'r_barbara', 'Huhtamaki Foodservice', 'erp_upload', 'r_paperboard', 'true'],
    ['ZP007117', '90mm Compostable CPLA Hot Cup Sip Lid (White)', 'z3_ripple_cups', 'r_ie', 'r_barbara', 'Huhtamaki Foodservice', 'buyer_reviewing', 'r_pla', 'true'],
    ['ZP007118', '1000ml Kraft Rectangular Meal Prep Bowl', 'z3_kraft_bowls', 'r_uk', 'r_claire', 'Sabert Europe', 'qa_reviewing', 'r_kraft', 'true'],
    ['ZP007119', '9x9" Hinged Bagasse 3-Compartment Meal Box', 'z3_bagasse_clamshells', 'r_food', 'r_dermot', 'Vegware Ltd', 'draft', 'r_bagasse', 'false'],
    ['ZP007120', '2-Ply Interfold Paper Hand Towels (Z-Fold, 3000)', 'z3_centrefeed', 'r_ie', 'r_conor', 'Duni Group', 'erp_upload', 'r_paperboard', 'true'],
    ['ZP007121', '400mm x 300m x 17mu Extended Core Hand Stretch Film', 'z3_hand_stretch', 'r_uk', 'r_liam', 'Polpack Industrial', 'buyer_reviewing', 'r_lldpe', 'true'],
    ['ZP007122', '500mm x 250m Kraft Honeycomb Protective Wrap Roll', 'z2_honeycomb_d7561a', 'r_uk', 'r_sarah', 'Colpac Packaging', 'erp_upload', 'r_kraft', 'true'],
    ['ZP007123', 'Double-Wall Corrugated Shipping Box 450x350x300mm', 'z2_corrugate_ebcea4', 'r_ie', 'r_liam', 'Colpac Packaging', 'submitted', 'r_corrugated', 'false'],
    ['ZP007124', 'Black Powder-Free Nitrile Exam Gloves (Box 100, L)', 'z2_ppe_809f23', 'r_uk', 'r_conor', 'Polpack Industrial', 'erp_upload', 'r_nitrile', 'true'],
    ['ZP007125', '90L Heavy-Duty Black Refuse Sacks (Box 200)', 'z2_waste_disposal_829f23', 'r_ie', 'r_conor', 'Polpack Industrial', 'buyer_reviewing', 'r_lldpe', 'true'],
    ['ZP007126', '33cm 2-Ply Black Cocktail Napkins (2000 Pack)', 'z2_napkins_709f23', 'r_food', 'r_claire', 'Duni Group', 'erp_upload', 'r_paperboard', 'true'],
    ['ZP007127', '1230mm x 3000m Agricultural Round Bale Netwrap', 'z2_net_14a80e', 'r_swan', 'r_liam', 'Polpack Industrial', 'submitted', 'r_pp', 'false'],
    ['ZP007128', '100x150mm Direct Thermal Courier Labels (500/Roll)', 'z2_label_a026ad', 'r_uk', 'r_sarah', 'Colpac Packaging', 'draft', 'r_paperboard', 'false'],
    ['ZP007129', 'Foil Takeaway Container No.6a + Board Lid (500)', 'z2_containers_689f23', 'r_food', 'r_dermot', 'Sabert Europe', 'qa_reviewing', 'r_alu', 'true'],
    ['ZP007130', 'Semi-Automatic Turntable Pallet Wrapper ST-2000', 'z2_packaging_machine_f0eccd', 'r_uk', 'r_liam', 'Polpack Industrial', 'buyer_reviewing', 'r_steel', 'true'],
    ['ZP007131', '12oz Single-Wall White Vending Paper Cup (1000)', 'z2_beverages_669f23', 'r_ie', 'r_barbara', 'Benders Paper', 'erp_upload', 'r_paperboard', 'true'],
    ['ZP007132', 'Flat-Handle Medium Brown Kraft Bag (250 Pack)', 'z3_kraft_carrier', 'r_food', 'r_claire', 'Benders Paper', 'submitted', 'r_kraft', 'false'],
    ['ZP007133', '500ml Microwaveable Black PP Deli Tub + Lid (500)', 'z2_containers_689f23', 'r_food', 'r_dermot', 'Dart Container', 'draft', 'r_pp', 'false'],
  ];

  const products = sample.map((s) => ({
    sku: s.sku,
    family: 'zeus_product',
    type: s.sku === '35STD50' ? 'configurable' : 'simple',
    parent: null,
    status: s.status,
    ...(s.sku === '35STD50'
      ? {
          variants: [
            { sku: '35STD50-WHT', attributes: { zeus_color: 'White' } },
            { sku: '35STD50-BLK', attributes: { zeus_color: 'Matte Black' } },
            { sku: '35STD50-SS', attributes: { zeus_color: 'Brushed Steel' } },
          ],
        }
      : {}),
    created_at: '2026-10-15T09:00:00Z',
    updated_at: s.updated,
    values: {
      categories: [s.category],
      common: {
        sku: s.sku,
        zeusentity: s.entity,
        salesperson: s.buyer,
        supplieraccount: s.supplier,
        supplierstockcode: s.supplierCode,
        uniquestockcode: `Z-${s.sku}`,
        zeus_status: s.stage,
        infosheetrevno: s.rev,
        infosheetrevreason: s.revReason,
        revisiondate: s.updated.slice(0, 10),
        zeus_brand: s.brand,
        zeus_color: s.color,
        ...(s.capacity ? { zeus_capacity: s.capacity } : {}),
        ...(s.thickness ? { thickness: s.thickness } : {}),
        materialtype: s.material,
        application: s.app,
        countryoforigin: s.origin,
        zeusbarcode: s.barcode,
        productdimensionl: s.l,
        productdimensionw: s.w,
        productdimensionh: s.h,
        productdimensions: `${s.l}x${s.w}x${s.h}`,
        netmass: s.net,
        grossweight: s.gross,
        volumebaseum: s.vol,
        casequantity: s.caseQty,
        web_pallettype: s.palletType,
        ...(s.palletQty ? { palletquantity: s.palletQty } : {}),
        leadperiod: s.lead,
        sellingunit: s.unit,
        web_sellingasfsc: s.fsc,
        web_webopenitem: s.webOpen,
        zeus_certifications: s.certs,
        image: `thumbs/${s.sku}.svg`,
      },
      channel_locale_specific: {
        ecommerce: {
          en_US: {
            name: s.name,
            short_description: s.shortDesc,
            description: s.desc,
            url_key: s.sku.toLowerCase(),
            meta_title: `${s.name} | Zeus Packaging`,
            meta_description: `${s.name}. Supplied in cases of ${s.caseQty} by Zeus Packaging.`,
          },
          fr_FR: {
            name: s.name,
          },
        },
        default: {
          en_US: {
            name: s.name,
            short_description: s.shortDesc,
            description: s.desc,
          },
        },
      },
    },
  }));

  for (const [idx, [sku, name, cat, entity, buyer, supplier, stage, mat, statusStr]] of extras.entries()) {
    const rev = stage === 'erp_upload' ? '3' : stage === 'draft' ? '1' : '2';
    const day = String(10 + (idx % 18)).padStart(2, '0');
    products.push({
      sku,
      family: 'zeus_product',
      type: 'simple',
      parent: null,
      status: statusStr === 'true',
      created_at: '2026-10-18T10:00:00Z',
      updated_at: `2026-10-${day}T14:30:00Z`,
      values: {
        categories: [cat],
        common: {
          sku,
          zeusentity: entity,
          salesperson: buyer,
          supplieraccount: supplier,
          supplierstockcode: `SUP-${sku}`,
          uniquestockcode: `Z-${sku}`,
          zeus_status: stage,
          infosheetrevno: rev,
          infosheetrevreason: rev === '1' ? '' : 'Approved packaging spec',
          revisiondate: `2026-10-${day}`,
          zeus_brand: 'Agora',
          materialtype: mat,
          countryoforigin: idx % 2 === 0 ? 'r_gb' : 'r_ie',
          zeusbarcode: idx % 5 === 0 ? '' : '4006381333931',
          casequantity: String((idx + 1) * 50),
          web_pallettype: 'euro',
          leadperiod: '10',
          sellingunit: 'Case',
          web_sellingasfsc: mat === 'r_paperboard' || mat === 'r_kraft' ? 'true' : 'false',
          web_webopenitem: 'true',
          image: `thumbs/${sku}.svg`,
        },
        channel_locale_specific: {
          ecommerce: {
            en_US: {
              name,
              short_description: `Agora ${name}`,
              description: `<p>${name} for commercial catering and industrial packaging distribution across the UK and Ireland.</p><p>Supplied in trade cases with full product specification and compliance traceability.</p>`,
              url_key: sku.toLowerCase(),
              meta_title: `${name} | Zeus`,
            },
          },
          default: {
            en_US: { name, short_description: `Agora ${name}` },
          },
        },
      },
    });
  }

  return products;
}

function scoreProduct(p, channels) {
  const completeness = [];
  for (const ch of channels) {
    for (const loc of ch.locales) {
      const scoped = p.values?.channel_locale_specific?.[ch.code]?.[loc] ?? {};
      const common = p.values?.common ?? {};
      const checks = [
        !!scoped.name,
        !!scoped.short_description,
        !!scoped.description,
        !!common.zeusbarcode,
        !!common.supplieraccount,
        !!common.materialtype,
        !!common.countryoforigin,
        !!(p.values?.categories?.length),
      ];
      const score = Math.round((checks.filter(Boolean).length / checks.length) * 100);
      completeness.push({ channel: ch.code, locale: loc, score });
    }
  }
  return { ...p, completeness };
}

function mergeValues(target = {}, patch = {}) {
  const out = { ...target };
  for (const [k, v] of Object.entries(patch)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) {
      out[k] = mergeValues(out[k], v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

let cachedStore = null;
function loadStore() {
  if (cachedStore) return cachedStore;
  if (existsSync(STORE_FILE)) {
    cachedStore = JSON.parse(readFileSync(STORE_FILE, 'utf8'));
    return cachedStore;
  }
  const schema = buildSchema();
  const categories = buildCategories();
  const products = buildSeedProducts().map((p) => scoreProduct(p, schema.channels));
  cachedStore = { ...schema, categories, products };
  saveStore();
  return cachedStore;
}

function saveStore() {
  mkdirSync(dirname(STORE_FILE), { recursive: true });
  writeFileSync(STORE_FILE, JSON.stringify(cachedStore, null, 2));
}

const fail = (status, message, detail) => Object.assign(new Error(message), { status, detail });

function paginate(items, url) {
  const page = Math.max(1, Number(url.searchParams.get('page') || 1));
  const limit = Math.max(1, Number(url.searchParams.get('limit') || 100));
  const last_page = Math.max(1, Math.ceil(items.length / limit));
  const data = items.slice((page - 1) * limit, page * limit);
  return { data, current_page: page, last_page, total: items.length };
}

export async function localUno(path, init = {}) {
  const store = loadStore();
  const method = (init.method || 'GET').toUpperCase();
  const url = new URL(`http://local/${path}`);
  const parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
  const body = typeof init.body === 'string' && init.body ? JSON.parse(init.body) : null;

  if (method === 'GET' && parts[0] === 'attributes' && parts.length === 1) return paginate(store.attributes, url);
  if (method === 'GET' && parts[0] === 'families' && parts.length === 1) return paginate(store.families, url);
  if (method === 'GET' && parts[0] === 'channels' && parts.length === 1) return paginate(store.channels, url);
  if (method === 'GET' && parts[0] === 'attribute-groups' && parts.length === 1) return paginate(store.attributeGroups, url);
  if (method === 'GET' && parts[0] === 'categories' && parts.length === 1) return paginate(store.categories, url);

  if (parts[0] === 'attributes' && parts[2] === 'options') {
    const code = parts[1];
    const list = (store.options[code] ??= []);
    if (method === 'GET') return list;
    if (method === 'POST') {
      const items = Array.isArray(body) ? body : [body];
      list.push(...items);
      saveStore();
      return items;
    }
    if (method === 'PUT') {
      const items = Array.isArray(body) ? body : [body];
      for (const item of items) {
        const idx = list.findIndex((o) => o.code === item.code);
        if (idx >= 0) list[idx] = { ...list[idx], ...item };
      }
      saveStore();
      return items;
    }
    if (method === 'DELETE' && parts[3]) {
      const idx = list.findIndex((o) => o.code === parts[3]);
      if (idx >= 0) list.splice(idx, 1);
      saveStore();
      return { ok: true };
    }
  }

  if (parts[0] === 'categories') {
    if (method === 'POST' && parts.length === 1) {
      if (store.categories.some((c) => c.code === body.code)) throw fail(422, 'Category code already exists');
      store.categories.push(body);
      saveStore();
      return body;
    }
    if (method === 'PATCH' && parts[1]) {
      const idx = store.categories.findIndex((c) => c.code === parts[1]);
      if (idx < 0) throw fail(404, 'No such category');
      store.categories[idx] = { ...store.categories[idx], ...body };
      saveStore();
      return store.categories[idx];
    }
    if (method === 'DELETE' && parts[1]) {
      const idx = store.categories.findIndex((c) => c.code === parts[1]);
      if (idx >= 0) store.categories.splice(idx, 1);
      saveStore();
      return { ok: true };
    }
  }

  if (parts[0] === 'products' || parts[0] === 'configurable-products') {
    const wantType = parts[0] === 'configurable-products' ? 'configurable' : 'simple';
    if (method === 'GET' && parts.length === 1) {
      let list = store.products.filter((p) => (p.type === 'configurable' ? 'configurable' : 'simple') === wantType);
      const rawFilters = url.searchParams.get('filters');
      if (rawFilters) {
        const f = JSON.parse(rawFilters);
        const skuVal = f?.sku?.[0]?.value;
        if (skuVal != null) list = list.filter((p) => p.sku === skuVal);
      }
      return paginate(list, url);
    }
    if (method === 'GET' && parts[1]) {
      const p = store.products.find((x) => x.sku === parts[1]);
      if (!p) throw fail(404, 'No such product');
      return p;
    }
    if (method === 'POST' && parts.length === 1) {
      const sku = body?.values?.common?.sku;
      if (!sku) throw fail(422, 'SKU is required', { errors: { sku: ['SKU is required'] } });
      if (store.products.some((p) => p.sku === sku)) throw fail(422, `SKU "${sku}" already exists`, { errors: { sku: [`SKU "${sku}" already exists`] } });
      const now = new Date().toISOString();
      const created = scoreProduct(
        {
          sku,
          family: body.family || 'zeus_product',
          type: 'simple',
          parent: body.parent ?? null,
          status: !!body.status,
          created_at: now,
          updated_at: now,
          values: body.values ?? { common: { sku } },
        },
        store.channels,
      );
      store.products.unshift(created);
      saveStore();
      return created;
    }
    if (method === 'PATCH' && parts[1]) {
      const idx = store.products.findIndex((x) => x.sku === parts[1]);
      if (idx < 0) throw fail(404, 'No such product');
      const prev = store.products[idx];
      const next = scoreProduct(
        {
          ...prev,
          ...(body.status !== undefined ? { status: !!body.status } : {}),
          ...(body.values ? { values: mergeValues(prev.values, body.values) } : {}),
          updated_at: new Date().toISOString(),
        },
        store.channels,
      );
      store.products[idx] = next;
      saveStore();
      return next;
    }
  }

  throw fail(404, `Local PIM endpoint not handled: ${method} ${path}`);
}

export function localThumbSvg(sku) {
  const code = String(sku || 'PIM').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12);
  let hash = 0;
  for (const ch of code) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const palettes = [
    ['#eef3fe', '#2f63d3'],
    ['#eaf6f1', '#1a8f6a'],
    ['#fdf6e7', '#b4690e'],
    ['#f2f5fa', '#14233d'],
  ];
  const [bg, fg] = palettes[hash % palettes.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
  <rect width="160" height="160" rx="16" fill="${bg}"/>
  <g fill="none" stroke="${fg}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity="0.85">
    <path d="M80 34 122 56v48L80 126 38 104V56z"/>
    <path d="M38 56l42 22 42-22M80 78v48"/>
  </g>
  <text x="80" y="146" text-anchor="middle" font-family="monospace" font-size="12" font-weight="600" fill="${fg}">${code}</text>
</svg>`;
}
