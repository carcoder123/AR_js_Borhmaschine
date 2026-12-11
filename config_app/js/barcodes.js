/**
 * Barcode-Generator für AR.js Matrix-Marker (tabellenbasiert).
 *
 * Muster + Geometrie stammen aus barcodes_data.js (auto-generiert aus der
 * offiziellen artoolkit-barcode-markers-collection). Verfügbare Typen:
 *   4x4_BCH_13_9_3 (512 Werte, Standard), 4x4_BCH_13_5_5 (32),
 *   5x5_BCH_22_12_5 (4096), 5x5_BCH_22_7_7 (128),
 *   3x3_PARITY65 (32), 3x3 (64), 3x3_HAMMING63 (8, Legacy).
 *
 * Zeichnen: dunkler Grund (in der Sammlung: schwarz), helle Zellen bei
 * Bit=1. Zellgrenzen kumulativ per floor – für 4x4_BCH_13_9_3,
 * 4x4_BCH_13_5_5 und 3x3 damit pixelidentisch zum Original; die übrigen
 * Typen weichen an Zellrändern um ≤1 px ab (strukturell identisch,
 * für Druck und Erkennung irrelevant).
 */

(function(global) {
  'use strict';

  var DATA = global.ARCodesData;
  if (!DATA || !DATA.types) {
    throw new Error('barcodes_data.js (Muster-Tabelle) wurde nicht geladen.');
  }

  var TYPES = Object.keys(DATA.types);
  var DEFAULT_TYPE = '4x4_BCH_13_9_3';
  if (!DATA.types[DEFAULT_TYPE]) DEFAULT_TYPE = TYPES[0];
  var currentType = DEFAULT_TYPE;

  function typeInfo(type) {
    var t = DATA.types[type];
    if (!t) throw new Error('Unbekannter Barcode-Typ: ' + type);
    return t;
  }

  function hasType(type) {
    return !!(type && DATA.types[type]);
  }

  function setType(type) {
    if (!hasType(type)) throw new Error('Unbekannter Barcode-Typ: ' + type);
    currentType = type;
  }

  function getType() {
    return currentType;
  }

  /** Höchster gültiger Barcode-Wert (inklusive) für den Typ */
  function maxValue(type) {
    return typeInfo(type || currentType).count - 1;
  }

  function hasPattern(value, type) {
    var t = typeInfo(type || currentType);
    return typeof value === 'number' && isFinite(value) &&
      value === Math.floor(value) && value >= 0 && value < t.count;
  }

  /**
   * Zeichnet einen Barcode-Marker auf ein Canvas
   * @param {number} value  Barcode-Wert (0 … count-1, typabhängig)
   * @param {number} size   Ausgabegröße in Pixeln
   * @param {string} [type] Barcode-Typ (Standard: aktuell gewählter Typ)
   * @returns {HTMLCanvasElement|null} null, wenn der Wert ungültig ist
   */
  function drawBarcode(value, size, type) {
    var t = typeInfo(type || currentType);
    if (!hasPattern(value, type || currentType)) return null;

    size = size || t.total;
    var canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext('2d');

    // Grund + helle Zellen (Sammlung: schwarzer Grund, hell = 1)
    var bg = (t.bg === 0) ? '#000000' : '#ffffff';
    var fg = (t.bg === 0) ? '#ffffff' : '#000000';
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    var scale = size / t.total;
    var offset = t.offset * scale;
    var cell = (t.pattern * scale) / t.grid;

    var bits = t.patterns.substr(value * t.grid * t.grid, t.grid * t.grid);
    ctx.fillStyle = fg;
    for (var i = 0; i < bits.length; i++) {
      if (bits.charAt(i) !== '1') continue;
      var r = Math.floor(i / t.grid);
      var c = i % t.grid;
      var x0 = Math.floor(offset + c * cell);
      var x1 = Math.floor(offset + (c + 1) * cell);
      var y0 = Math.floor(offset + r * cell);
      var y1 = Math.floor(offset + (r + 1) * cell);
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    return canvas;
  }

  /** Erzeugt den Barcode als PNG-Blob (zum Upload oder Download) */
  function toBlob(value, size, type) {
    var canvas = drawBarcode(value, size, type);
    if (!canvas) return Promise.reject(new Error('Unbekannter Barcode-Wert: ' + value));
    return new Promise(function(resolve, reject) {
      canvas.toBlob(function(blob) {
        if (blob) resolve(blob); else reject(new Error('toBlob fehlgeschlagen'));
      }, 'image/png');
    });
  }

  global.ARCodes = {
    TYPES: TYPES,
    DEFAULT_TYPE: DEFAULT_TYPE,
    hasType: hasType,
    setType: setType,
    getType: getType,
    maxValue: maxValue,
    hasPattern: hasPattern,
    drawBarcode: drawBarcode,
    toBlob: toBlob
  };

})(window);