export interface ProductColorway {
 id: 'black-lambskin' | 'bone' | 'amber-stitch';
 name: string;
 shortName: string;
 refCode: string;
 price: number;
 desc: string;
 atelierNote: string;
 swatch: string;
}

export const PRODUCT_COLORWAYS: ProductColorway[] = [
 {
  id: 'black-lambskin',
  name: 'Black Lambskin',
  shortName: 'Black',
  refCode: 'SABLE / RB–001',
  price: 890,
  desc: 'Full-grain black lambskin pressed with tonal rosettes on a sculpted rubber sole.',
  atelierNote: 'Tonal rosettes pressed directly into full-grain black lambskin.',
  swatch: '#121715'
 },
 {
  id: 'bone',
  name: 'Bone',
  shortName: 'Bone',
  refCode: 'SABLE / RB–002',
  price: 940,
  desc: 'Unbleached matte calfskin with pressed rosettes, anchored on a dark vulcanized sole.',
  atelierNote: 'Unbleached chalk calfskin grounded by a matte obsidian lug sole.',
  swatch: '#eee9dd'
 },
 {
  id: 'amber-stitch',
  name: 'Amber Stitch',
  shortName: 'Amber',
  refCode: 'SABLE / RB–003',
  price: 980,
  desc: 'Obsidian lambskin framed with waxed amber storm-welt stitching along the sole.',
  atelierNote: 'Hand-waxed amber welt stitching tracing the sculptural sole edge.',
  swatch: '#d9ab55'
 }
];

export const EU_SIZES = ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46'];

export interface LightboxPlate {
 src: string;
 avif?: string;
 title: string;
 code: string;
 alt: string;
}

