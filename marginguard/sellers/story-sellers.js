'use strict';
/* The Sellers story for the shared 3D engine (../home3d-scene.js). The scroll is the timeline:
     0  the seller's records in a pile: customer orders, shipments, invoices
     1  "Add your records": they sort themselves into orders, shipments and invoices
     2  "Check before you send": draft INV-2053 lines up with order SO-783 and shipment SHP-333; the pen circles the
        2,200 billed and underlines the 2,000 shipped
     3  "Send it right": the draft drops away and INV-2053 comes forward corrected to 2,000, stamped Sent
     4  "Answer claims with proof": the customer's claim (200 short) arrives; the signed-for shipment comes forward with
        the pen on its 2,000, and the claim is stamped Not owed, with proof
   The records are the ones on the live Sellers page (Harbor Fasteners and its customer Northgate Parts, all fictional). */
(function () {
  var HIDE = [[1.4, -8, 1], [0.5, 0.1, 0.4]], GONE = [[-0.6, -8, -1], [0.6, 0.2, -0.3]];
  var inv = function (no, meta, rows, total, foot, kind) {
    return { kind: kind || 'Invoice', no: no, party: 'Northgate Parts', meta: meta, cols: ['Item', 'Qty', 'Unit price', 'Amount'], rows: rows, total: ['Total', total], foot: foot };
  };
  window.MG_STORY = {
    specs: [
      inv('INV-2053', ['Order SO-783', 'Draft, not yet sent'], [['WASHER-M8', '2,200', '0.12', '264.00']], '264.00', 'From Harbor Fasteners', 'Invoice, draft'),
      { kind: 'Customer order', no: 'SO-783', party: 'Northgate Parts', meta: ['What they ordered, at the agreed price'], cols: ['Item', 'Qty', 'Unit price', 'Amount'], rows: [['WASHER-M8', '2,000', '0.12', '240.00']], total: ['Total', '240.00'], foot: 'Agreed with Northgate Parts' },
      { kind: 'Shipment', no: 'SHP-333', party: 'Northgate Parts', meta: ['What you shipped'], cols: ['Item', 'Shipped', 'Signed for', 'Short'], rows: [['WASHER-M8', '2,000', '2,000', '0']], total: ['Signed for', '2,000'], foot: 'Delivered and signed for' },
      inv('INV-2053', ['Order SO-783', 'Kept exactly as it went out'], [['WASHER-M8', '2,000', '0.12', '240.00']], '240.00', 'From Harbor Fasteners'),
      { kind: 'Customer order', no: 'SO-781', party: 'Northgate Parts', meta: ['What they ordered, at the agreed price'], cols: ['Item', 'Qty', 'Unit price', 'Amount'], rows: [['HEX-BOLT-M8', '5,000', '0.80', '4,000.00']], total: ['Total', '4,000.00'], foot: 'Agreed with Northgate Parts' },
      { kind: 'Shipment', no: 'SHP-331', party: 'Northgate Parts', meta: ['What you shipped'], cols: ['Item', 'Shipped', 'Signed for', 'Short'], rows: [['HEX-BOLT-M8', '5,000', '5,000', '0']], total: ['Signed for', '5,000'], foot: 'Delivered and signed for' },
      inv('INV-2051', ['Order SO-781', 'Ready to send'], [['HEX-BOLT-M8', '5,000', '0.80', '4,000.00']], '4,000.00', 'From Harbor Fasteners'),
      { kind: 'Claim from your customer', no: 'About INV-2053', party: 'Northgate Parts', meta: ['They say 200 short'], cols: ['Item', 'Billed', 'They say', 'Claimed'], rows: [['WASHER-M8', '2,000', '1,800', '24.00']], total: ['Claimed', '24.00'], foot: 'Reply by the date on the letter' }
    ],
    pose: function (stageNo, i) {
      switch (stageNo) {
        case 0: {                                                      // the pile
          if (i === 3 || i === 7) return HIDE;
          var order = [0, 1, 2, 4, 5, 6].indexOf(i), k = 5 - order, jx = Math.sin(i * 12.9) * 0.22, jy = Math.cos(i * 7.3) * 0.2;
          return [[jx, -1.1 + k * 0.075 + jy, k * 0.06], [-0.98 + Math.sin(i) * 0.04, 0.18 + Math.sin(i * 3.1) * 0.05, 0.28 + Math.sin(i * 5.7) * 0.22]];
        }
        case 1: {                                                      // orders, shipments, invoices
          if (i === 3 || i === 7) return HIDE;
          var col = { 1: 0, 4: 0, 2: 1, 5: 1, 0: 2, 6: 2 }[i], back = (i === 4 || i === 5 || i === 6) ? 1 : 0;
          return [[-2.55 + col * 2.55 + back * 0.08, 0.1 + back * 0.12, 0.9 - col * 0.9 - back * 0.18], [-0.2, -0.24 - col * 0.09, back ? 0.03 : -0.01]];
        }
        case 2: {                                                      // the draft against its order and shipment
          if (i === 3 || i === 7) return HIDE;
          if (i === 0) return [[-2.4, 0, 0.9], [-0.08, -0.2, 0]];
          if (i === 1) return [[0, 0.05, 0.3], [-0.08, -0.26, 0]];
          if (i === 2) return [[2.4, 0.1, -0.3], [-0.08, -0.32, 0]];
          var j = i - 4;
          return [[-3.0 + j * 0.14, 0.45 + j * 0.12, -1.2 - j * 0.3], [-0.12, -0.26, j * 0.03]];
        }
        case 3: {                                                      // corrected and sent
          if (i === 7) return HIDE;
          if (i === 0) return GONE;
          if (i === 3) return [[0.4, -0.05, 1.6], [0.02, -0.26, 0.02]];
          if (i === 1) return [[-2.05, 0.15, 0.1], [0.02, 0.34, 0.04]];
          if (i === 2) return [[3.0, 0.3, -0.9], [0, -0.5, -0.03]];
          return [[-1.6 + (i - 4) * 0.7, 6.5 + (i - 4) * 0.2, -9], [-0.2, 0.1, (i - 4) * 0.05]];
        }
        default: {                                                     // the claim, answered with the shipment
          if (i === 0) return GONE;
          if (i === 7) return [[1.05, -0.1, 1.5], [0.02, -0.24, 0.035]];
          if (i === 2) return [[-1.85, 0.25, 0.1], [0.02, 0.32, -0.04]];
          if (i === 3) return [[3.6, 0.8, -2.6], [0, -0.5, -0.03]];
          if (i === 1) return [[-3.9, 0.5, -1.8], [0, 0.5, 0.03]];
          return [[-1.6 + (i - 4) * 0.7, 7.5 + (i - 4) * 0.2, -10], [-0.2, 0.1, (i - 4) * 0.05]];
        }
      }
    },
    deck: {
      wide: [[[3.35, 0.45, 0], 1.0], [[3.1, 0, 0], 0.72], [[3.1, 0, 0], 0.72], [[2.9, 0, 0], 0.95], [[2.95, 0, 0], 0.95]],
      narrow: [[[0, 2.1, 0], 0.78], [[0, 2.2, 0], 0.46], [[0, 2.2, 0], 0.46], [[-0.15, 1.95, 0], 0.6], [[-0.2, 1.95, 0], 0.55]]
    },
    cam: { wide: [[0.5, 1.1, 13], [0.3, 0.5, 13], [0.3, 0.4, 13], [0.15, 0.2, 12.2], [0.2, 0.35, 12.4]],
           narrow: [[0, 0.6, 15.5], [0, 0.4, 15.5], [0, 0.4, 15.5], [0, 0.3, 15], [0, 0.4, 15]] },
    rings: [{ sheet: 0, cell: 'r0c1', from: 1.55, dur: 0.4 },               // 2,200 billed on the draft
            { sheet: 2, cell: 'r0c2', from: 3.45, dur: 0.4 }],              // 2,000 signed for, against the claim
    unders: [{ sheet: 2, cell: 'r0c1', from: 1.8, dur: 0.3, until: 2.6 }],  // 2,000 shipped
    markers: { cells: [[0, 'r0c1'], [1, 'r0c1'], [2, 'r0c1']], in: [1.4, 0.4], out: [2.45, 0.35] },
    links: [[0, 'r0c1', 1, 'r0c1'], [0, 'r0c1', 2, 'r0c1']],
    stamps: [{ sheet: 3, at: [452, 690], lines: ['Sent', 'INV-2053'], from: 2.72, dur: 0.22 },
             { sheet: 7, at: [452, 690], lines: ['Not owed', 'with proof'], from: 3.72, dur: 0.22 }],
    coins: null
  };
})();
