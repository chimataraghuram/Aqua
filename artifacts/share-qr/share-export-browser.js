(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // node_modules/qrcode-generator/qrcode.js
  var require_qrcode = __commonJS({
    "node_modules/qrcode-generator/qrcode.js"(exports, module) {
      var qrcode2 = (function() {
        var qrcode3 = function(typeNumber, errorCorrectionLevel) {
          var PAD0 = 236;
          var PAD1 = 17;
          var _typeNumber = typeNumber;
          var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
          var _modules = null;
          var _moduleCount = 0;
          var _dataCache = null;
          var _dataList = [];
          var _this = {};
          var makeImpl = function(test, maskPattern) {
            _moduleCount = _typeNumber * 4 + 17;
            _modules = (function(moduleCount) {
              var modules = new Array(moduleCount);
              for (var row = 0; row < moduleCount; row += 1) {
                modules[row] = new Array(moduleCount);
                for (var col = 0; col < moduleCount; col += 1) {
                  modules[row][col] = null;
                }
              }
              return modules;
            })(_moduleCount);
            setupPositionProbePattern(0, 0);
            setupPositionProbePattern(_moduleCount - 7, 0);
            setupPositionProbePattern(0, _moduleCount - 7);
            setupPositionAdjustPattern();
            setupTimingPattern();
            setupTypeInfo(test, maskPattern);
            if (_typeNumber >= 7) {
              setupTypeNumber(test);
            }
            if (_dataCache == null) {
              _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
            }
            mapData(_dataCache, maskPattern);
          };
          var setupPositionProbePattern = function(row, col) {
            for (var r = -1; r <= 7; r += 1) {
              if (row + r <= -1 || _moduleCount <= row + r) continue;
              for (var c = -1; c <= 7; c += 1) {
                if (col + c <= -1 || _moduleCount <= col + c) continue;
                if (0 <= r && r <= 6 && (c == 0 || c == 6) || 0 <= c && c <= 6 && (r == 0 || r == 6) || 2 <= r && r <= 4 && 2 <= c && c <= 4) {
                  _modules[row + r][col + c] = true;
                } else {
                  _modules[row + r][col + c] = false;
                }
              }
            }
          };
          var getBestMaskPattern = function() {
            var minLostPoint = 0;
            var pattern = 0;
            for (var i = 0; i < 8; i += 1) {
              makeImpl(true, i);
              var lostPoint = QRUtil.getLostPoint(_this);
              if (i == 0 || minLostPoint > lostPoint) {
                minLostPoint = lostPoint;
                pattern = i;
              }
            }
            return pattern;
          };
          var setupTimingPattern = function() {
            for (var r = 8; r < _moduleCount - 8; r += 1) {
              if (_modules[r][6] != null) {
                continue;
              }
              _modules[r][6] = r % 2 == 0;
            }
            for (var c = 8; c < _moduleCount - 8; c += 1) {
              if (_modules[6][c] != null) {
                continue;
              }
              _modules[6][c] = c % 2 == 0;
            }
          };
          var setupPositionAdjustPattern = function() {
            var pos = QRUtil.getPatternPosition(_typeNumber);
            for (var i = 0; i < pos.length; i += 1) {
              for (var j = 0; j < pos.length; j += 1) {
                var row = pos[i];
                var col = pos[j];
                if (_modules[row][col] != null) {
                  continue;
                }
                for (var r = -2; r <= 2; r += 1) {
                  for (var c = -2; c <= 2; c += 1) {
                    if (r == -2 || r == 2 || c == -2 || c == 2 || r == 0 && c == 0) {
                      _modules[row + r][col + c] = true;
                    } else {
                      _modules[row + r][col + c] = false;
                    }
                  }
                }
              }
            }
          };
          var setupTypeNumber = function(test) {
            var bits = QRUtil.getBCHTypeNumber(_typeNumber);
            for (var i = 0; i < 18; i += 1) {
              var mod = !test && (bits >> i & 1) == 1;
              _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
            }
            for (var i = 0; i < 18; i += 1) {
              var mod = !test && (bits >> i & 1) == 1;
              _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
            }
          };
          var setupTypeInfo = function(test, maskPattern) {
            var data = _errorCorrectionLevel << 3 | maskPattern;
            var bits = QRUtil.getBCHTypeInfo(data);
            for (var i = 0; i < 15; i += 1) {
              var mod = !test && (bits >> i & 1) == 1;
              if (i < 6) {
                _modules[i][8] = mod;
              } else if (i < 8) {
                _modules[i + 1][8] = mod;
              } else {
                _modules[_moduleCount - 15 + i][8] = mod;
              }
            }
            for (var i = 0; i < 15; i += 1) {
              var mod = !test && (bits >> i & 1) == 1;
              if (i < 8) {
                _modules[8][_moduleCount - i - 1] = mod;
              } else if (i < 9) {
                _modules[8][15 - i - 1 + 1] = mod;
              } else {
                _modules[8][15 - i - 1] = mod;
              }
            }
            _modules[_moduleCount - 8][8] = !test;
          };
          var mapData = function(data, maskPattern) {
            var inc = -1;
            var row = _moduleCount - 1;
            var bitIndex = 7;
            var byteIndex = 0;
            var maskFunc = QRUtil.getMaskFunction(maskPattern);
            for (var col = _moduleCount - 1; col > 0; col -= 2) {
              if (col == 6) col -= 1;
              while (true) {
                for (var c = 0; c < 2; c += 1) {
                  if (_modules[row][col - c] == null) {
                    var dark = false;
                    if (byteIndex < data.length) {
                      dark = (data[byteIndex] >>> bitIndex & 1) == 1;
                    }
                    var mask = maskFunc(row, col - c);
                    if (mask) {
                      dark = !dark;
                    }
                    _modules[row][col - c] = dark;
                    bitIndex -= 1;
                    if (bitIndex == -1) {
                      byteIndex += 1;
                      bitIndex = 7;
                    }
                  }
                }
                row += inc;
                if (row < 0 || _moduleCount <= row) {
                  row -= inc;
                  inc = -inc;
                  break;
                }
              }
            }
          };
          var createBytes = function(buffer, rsBlocks) {
            var offset = 0;
            var maxDcCount = 0;
            var maxEcCount = 0;
            var dcdata = new Array(rsBlocks.length);
            var ecdata = new Array(rsBlocks.length);
            for (var r = 0; r < rsBlocks.length; r += 1) {
              var dcCount = rsBlocks[r].dataCount;
              var ecCount = rsBlocks[r].totalCount - dcCount;
              maxDcCount = Math.max(maxDcCount, dcCount);
              maxEcCount = Math.max(maxEcCount, ecCount);
              dcdata[r] = new Array(dcCount);
              for (var i = 0; i < dcdata[r].length; i += 1) {
                dcdata[r][i] = 255 & buffer.getBuffer()[i + offset];
              }
              offset += dcCount;
              var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
              var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);
              var modPoly = rawPoly.mod(rsPoly);
              ecdata[r] = new Array(rsPoly.getLength() - 1);
              for (var i = 0; i < ecdata[r].length; i += 1) {
                var modIndex = i + modPoly.getLength() - ecdata[r].length;
                ecdata[r][i] = modIndex >= 0 ? modPoly.getAt(modIndex) : 0;
              }
            }
            var totalCodeCount = 0;
            for (var i = 0; i < rsBlocks.length; i += 1) {
              totalCodeCount += rsBlocks[i].totalCount;
            }
            var data = new Array(totalCodeCount);
            var index = 0;
            for (var i = 0; i < maxDcCount; i += 1) {
              for (var r = 0; r < rsBlocks.length; r += 1) {
                if (i < dcdata[r].length) {
                  data[index] = dcdata[r][i];
                  index += 1;
                }
              }
            }
            for (var i = 0; i < maxEcCount; i += 1) {
              for (var r = 0; r < rsBlocks.length; r += 1) {
                if (i < ecdata[r].length) {
                  data[index] = ecdata[r][i];
                  index += 1;
                }
              }
            }
            return data;
          };
          var createData = function(typeNumber2, errorCorrectionLevel2, dataList) {
            var rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, errorCorrectionLevel2);
            var buffer = qrBitBuffer();
            for (var i = 0; i < dataList.length; i += 1) {
              var data = dataList[i];
              buffer.put(data.getMode(), 4);
              buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
              data.write(buffer);
            }
            var totalDataCount = 0;
            for (var i = 0; i < rsBlocks.length; i += 1) {
              totalDataCount += rsBlocks[i].dataCount;
            }
            if (buffer.getLengthInBits() > totalDataCount * 8) {
              throw "code length overflow. (" + buffer.getLengthInBits() + ">" + totalDataCount * 8 + ")";
            }
            if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
              buffer.put(0, 4);
            }
            while (buffer.getLengthInBits() % 8 != 0) {
              buffer.putBit(false);
            }
            while (true) {
              if (buffer.getLengthInBits() >= totalDataCount * 8) {
                break;
              }
              buffer.put(PAD0, 8);
              if (buffer.getLengthInBits() >= totalDataCount * 8) {
                break;
              }
              buffer.put(PAD1, 8);
            }
            return createBytes(buffer, rsBlocks);
          };
          _this.addData = function(data, mode) {
            mode = mode || "Byte";
            var newData = null;
            switch (mode) {
              case "Numeric":
                newData = qrNumber(data);
                break;
              case "Alphanumeric":
                newData = qrAlphaNum(data);
                break;
              case "Byte":
                newData = qr8BitByte(data);
                break;
              case "Kanji":
                newData = qrKanji(data);
                break;
              default:
                throw "mode:" + mode;
            }
            _dataList.push(newData);
            _dataCache = null;
          };
          _this.isDark = function(row, col) {
            if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
              throw row + "," + col;
            }
            return _modules[row][col];
          };
          _this.getModuleCount = function() {
            return _moduleCount;
          };
          _this.make = function() {
            if (_typeNumber < 1) {
              var typeNumber2 = 1;
              for (; typeNumber2 < 40; typeNumber2++) {
                var rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, _errorCorrectionLevel);
                var buffer = qrBitBuffer();
                for (var i = 0; i < _dataList.length; i++) {
                  var data = _dataList[i];
                  buffer.put(data.getMode(), 4);
                  buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
                  data.write(buffer);
                }
                var totalDataCount = 0;
                for (var i = 0; i < rsBlocks.length; i++) {
                  totalDataCount += rsBlocks[i].dataCount;
                }
                if (buffer.getLengthInBits() <= totalDataCount * 8) {
                  break;
                }
              }
              _typeNumber = typeNumber2;
            }
            makeImpl(false, getBestMaskPattern());
          };
          _this.createTableTag = function(cellSize, margin) {
            cellSize = cellSize || 2;
            margin = typeof margin == "undefined" ? cellSize * 4 : margin;
            var qrHtml = "";
            qrHtml += '<table style="';
            qrHtml += " border-width: 0px; border-style: none;";
            qrHtml += " border-collapse: collapse;";
            qrHtml += " padding: 0px; margin: " + margin + "px;";
            qrHtml += '">';
            qrHtml += "<tbody>";
            for (var r = 0; r < _this.getModuleCount(); r += 1) {
              qrHtml += "<tr>";
              for (var c = 0; c < _this.getModuleCount(); c += 1) {
                qrHtml += '<td style="';
                qrHtml += " border-width: 0px; border-style: none;";
                qrHtml += " border-collapse: collapse;";
                qrHtml += " padding: 0px; margin: 0px;";
                qrHtml += " width: " + cellSize + "px;";
                qrHtml += " height: " + cellSize + "px;";
                qrHtml += " background-color: ";
                qrHtml += _this.isDark(r, c) ? "#000000" : "#ffffff";
                qrHtml += ";";
                qrHtml += '"/>';
              }
              qrHtml += "</tr>";
            }
            qrHtml += "</tbody>";
            qrHtml += "</table>";
            return qrHtml;
          };
          _this.createSvgTag = function(cellSize, margin, alt, title) {
            var opts = {};
            if (typeof arguments[0] == "object") {
              opts = arguments[0];
              cellSize = opts.cellSize;
              margin = opts.margin;
              alt = opts.alt;
              title = opts.title;
            }
            cellSize = cellSize || 2;
            margin = typeof margin == "undefined" ? cellSize * 4 : margin;
            alt = typeof alt === "string" ? { text: alt } : alt || {};
            alt.text = alt.text || null;
            alt.id = alt.text ? alt.id || "qrcode-description" : null;
            title = typeof title === "string" ? { text: title } : title || {};
            title.text = title.text || null;
            title.id = title.text ? title.id || "qrcode-title" : null;
            var size = _this.getModuleCount() * cellSize + margin * 2;
            var c, mc, r, mr, qrSvg = "", rect;
            rect = "l" + cellSize + ",0 0," + cellSize + " -" + cellSize + ",0 0,-" + cellSize + "z ";
            qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
            qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : "";
            qrSvg += ' viewBox="0 0 ' + size + " " + size + '" ';
            qrSvg += ' preserveAspectRatio="xMinYMin meet"';
            qrSvg += title.text || alt.text ? ' role="img" aria-labelledby="' + escapeXml([title.id, alt.id].join(" ").trim()) + '"' : "";
            qrSvg += ">";
            qrSvg += title.text ? '<title id="' + escapeXml(title.id) + '">' + escapeXml(title.text) + "</title>" : "";
            qrSvg += alt.text ? '<description id="' + escapeXml(alt.id) + '">' + escapeXml(alt.text) + "</description>" : "";
            qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
            qrSvg += '<path d="';
            for (r = 0; r < _this.getModuleCount(); r += 1) {
              mr = r * cellSize + margin;
              for (c = 0; c < _this.getModuleCount(); c += 1) {
                if (_this.isDark(r, c)) {
                  mc = c * cellSize + margin;
                  qrSvg += "M" + mc + "," + mr + rect;
                }
              }
            }
            qrSvg += '" stroke="transparent" fill="black"/>';
            qrSvg += "</svg>";
            return qrSvg;
          };
          _this.createDataURL = function(cellSize, margin) {
            cellSize = cellSize || 2;
            margin = typeof margin == "undefined" ? cellSize * 4 : margin;
            var size = _this.getModuleCount() * cellSize + margin * 2;
            var min = margin;
            var max = size - margin;
            return createDataURL(size, size, function(x, y) {
              if (min <= x && x < max && min <= y && y < max) {
                var c = Math.floor((x - min) / cellSize);
                var r = Math.floor((y - min) / cellSize);
                return _this.isDark(r, c) ? 0 : 1;
              } else {
                return 1;
              }
            });
          };
          _this.createImgTag = function(cellSize, margin, alt) {
            cellSize = cellSize || 2;
            margin = typeof margin == "undefined" ? cellSize * 4 : margin;
            var size = _this.getModuleCount() * cellSize + margin * 2;
            var img = "";
            img += "<img";
            img += ' src="';
            img += _this.createDataURL(cellSize, margin);
            img += '"';
            img += ' width="';
            img += size;
            img += '"';
            img += ' height="';
            img += size;
            img += '"';
            if (alt) {
              img += ' alt="';
              img += escapeXml(alt);
              img += '"';
            }
            img += "/>";
            return img;
          };
          var escapeXml = function(s) {
            var escaped = "";
            for (var i = 0; i < s.length; i += 1) {
              var c = s.charAt(i);
              switch (c) {
                case "<":
                  escaped += "&lt;";
                  break;
                case ">":
                  escaped += "&gt;";
                  break;
                case "&":
                  escaped += "&amp;";
                  break;
                case '"':
                  escaped += "&quot;";
                  break;
                default:
                  escaped += c;
                  break;
              }
            }
            return escaped;
          };
          var _createHalfASCII = function(margin) {
            var cellSize = 1;
            margin = typeof margin == "undefined" ? cellSize * 2 : margin;
            var size = _this.getModuleCount() * cellSize + margin * 2;
            var min = margin;
            var max = size - margin;
            var y, x, r1, r2, p;
            var blocks = {
              "\u2588\u2588": "\u2588",
              "\u2588 ": "\u2580",
              " \u2588": "\u2584",
              "  ": " "
            };
            var blocksLastLineNoMargin = {
              "\u2588\u2588": "\u2580",
              "\u2588 ": "\u2580",
              " \u2588": " ",
              "  ": " "
            };
            var ascii = "";
            for (y = 0; y < size; y += 2) {
              r1 = Math.floor((y - min) / cellSize);
              r2 = Math.floor((y + 1 - min) / cellSize);
              for (x = 0; x < size; x += 1) {
                p = "\u2588";
                if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
                  p = " ";
                }
                if (min <= x && x < max && min <= y + 1 && y + 1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
                  p += " ";
                } else {
                  p += "\u2588";
                }
                ascii += margin < 1 && y + 1 >= max ? blocksLastLineNoMargin[p] : blocks[p];
              }
              ascii += "\n";
            }
            if (size % 2 && margin > 0) {
              return ascii.substring(0, ascii.length - size - 1) + Array(size + 1).join("\u2580");
            }
            return ascii.substring(0, ascii.length - 1);
          };
          _this.createASCII = function(cellSize, margin) {
            cellSize = cellSize || 1;
            if (cellSize < 2) {
              return _createHalfASCII(margin);
            }
            cellSize -= 1;
            margin = typeof margin == "undefined" ? cellSize * 2 : margin;
            var size = _this.getModuleCount() * cellSize + margin * 2;
            var min = margin;
            var max = size - margin;
            var y, x, r, p;
            var white = Array(cellSize + 1).join("\u2588\u2588");
            var black = Array(cellSize + 1).join("  ");
            var ascii = "";
            var line = "";
            for (y = 0; y < size; y += 1) {
              r = Math.floor((y - min) / cellSize);
              line = "";
              for (x = 0; x < size; x += 1) {
                p = 1;
                if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
                  p = 0;
                }
                line += p ? white : black;
              }
              for (r = 0; r < cellSize; r += 1) {
                ascii += line + "\n";
              }
            }
            return ascii.substring(0, ascii.length - 1);
          };
          _this.renderTo2dContext = function(context, cellSize) {
            cellSize = cellSize || 2;
            var length = _this.getModuleCount();
            for (var row = 0; row < length; row++) {
              for (var col = 0; col < length; col++) {
                context.fillStyle = _this.isDark(row, col) ? "black" : "white";
                context.fillRect(row * cellSize, col * cellSize, cellSize, cellSize);
              }
            }
          };
          return _this;
        };
        qrcode3.stringToBytesFuncs = {
          "default": function(s) {
            var bytes = [];
            for (var i = 0; i < s.length; i += 1) {
              var c = s.charCodeAt(i);
              bytes.push(c & 255);
            }
            return bytes;
          }
        };
        qrcode3.stringToBytes = qrcode3.stringToBytesFuncs["default"];
        qrcode3.createStringToBytes = function(unicodeData, numChars) {
          var unicodeMap = (function() {
            var bin = base64DecodeInputStream(unicodeData);
            var read = function() {
              var b = bin.read();
              if (b == -1) throw "eof";
              return b;
            };
            var count = 0;
            var unicodeMap2 = {};
            while (true) {
              var b0 = bin.read();
              if (b0 == -1) break;
              var b1 = read();
              var b2 = read();
              var b3 = read();
              var k = String.fromCharCode(b0 << 8 | b1);
              var v = b2 << 8 | b3;
              unicodeMap2[k] = v;
              count += 1;
            }
            if (count != numChars) {
              throw count + " != " + numChars;
            }
            return unicodeMap2;
          })();
          var unknownChar = "?".charCodeAt(0);
          return function(s) {
            var bytes = [];
            for (var i = 0; i < s.length; i += 1) {
              var c = s.charCodeAt(i);
              if (c < 128) {
                bytes.push(c);
              } else {
                var b = unicodeMap[s.charAt(i)];
                if (typeof b == "number") {
                  if ((b & 255) == b) {
                    bytes.push(b);
                  } else {
                    bytes.push(b >>> 8);
                    bytes.push(b & 255);
                  }
                } else {
                  bytes.push(unknownChar);
                }
              }
            }
            return bytes;
          };
        };
        var QRMode = {
          MODE_NUMBER: 1 << 0,
          MODE_ALPHA_NUM: 1 << 1,
          MODE_8BIT_BYTE: 1 << 2,
          MODE_KANJI: 1 << 3
        };
        var QRErrorCorrectionLevel = {
          L: 1,
          M: 0,
          Q: 3,
          H: 2
        };
        var QRMaskPattern = {
          PATTERN000: 0,
          PATTERN001: 1,
          PATTERN010: 2,
          PATTERN011: 3,
          PATTERN100: 4,
          PATTERN101: 5,
          PATTERN110: 6,
          PATTERN111: 7
        };
        var QRUtil = (function() {
          var PATTERN_POSITION_TABLE = [
            [],
            [6, 18],
            [6, 22],
            [6, 26],
            [6, 30],
            [6, 34],
            [6, 22, 38],
            [6, 24, 42],
            [6, 26, 46],
            [6, 28, 50],
            [6, 30, 54],
            [6, 32, 58],
            [6, 34, 62],
            [6, 26, 46, 66],
            [6, 26, 48, 70],
            [6, 26, 50, 74],
            [6, 30, 54, 78],
            [6, 30, 56, 82],
            [6, 30, 58, 86],
            [6, 34, 62, 90],
            [6, 28, 50, 72, 94],
            [6, 26, 50, 74, 98],
            [6, 30, 54, 78, 102],
            [6, 28, 54, 80, 106],
            [6, 32, 58, 84, 110],
            [6, 30, 58, 86, 114],
            [6, 34, 62, 90, 118],
            [6, 26, 50, 74, 98, 122],
            [6, 30, 54, 78, 102, 126],
            [6, 26, 52, 78, 104, 130],
            [6, 30, 56, 82, 108, 134],
            [6, 34, 60, 86, 112, 138],
            [6, 30, 58, 86, 114, 142],
            [6, 34, 62, 90, 118, 146],
            [6, 30, 54, 78, 102, 126, 150],
            [6, 24, 50, 76, 102, 128, 154],
            [6, 28, 54, 80, 106, 132, 158],
            [6, 32, 58, 84, 110, 136, 162],
            [6, 26, 54, 82, 110, 138, 166],
            [6, 30, 58, 86, 114, 142, 170]
          ];
          var G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
          var G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
          var G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
          var _this = {};
          var getBCHDigit = function(data) {
            var digit = 0;
            while (data != 0) {
              digit += 1;
              data >>>= 1;
            }
            return digit;
          };
          _this.getBCHTypeInfo = function(data) {
            var d = data << 10;
            while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
              d ^= G15 << getBCHDigit(d) - getBCHDigit(G15);
            }
            return (data << 10 | d) ^ G15_MASK;
          };
          _this.getBCHTypeNumber = function(data) {
            var d = data << 12;
            while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
              d ^= G18 << getBCHDigit(d) - getBCHDigit(G18);
            }
            return data << 12 | d;
          };
          _this.getPatternPosition = function(typeNumber) {
            return PATTERN_POSITION_TABLE[typeNumber - 1];
          };
          _this.getMaskFunction = function(maskPattern) {
            switch (maskPattern) {
              case QRMaskPattern.PATTERN000:
                return function(i, j) {
                  return (i + j) % 2 == 0;
                };
              case QRMaskPattern.PATTERN001:
                return function(i, j) {
                  return i % 2 == 0;
                };
              case QRMaskPattern.PATTERN010:
                return function(i, j) {
                  return j % 3 == 0;
                };
              case QRMaskPattern.PATTERN011:
                return function(i, j) {
                  return (i + j) % 3 == 0;
                };
              case QRMaskPattern.PATTERN100:
                return function(i, j) {
                  return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 == 0;
                };
              case QRMaskPattern.PATTERN101:
                return function(i, j) {
                  return i * j % 2 + i * j % 3 == 0;
                };
              case QRMaskPattern.PATTERN110:
                return function(i, j) {
                  return (i * j % 2 + i * j % 3) % 2 == 0;
                };
              case QRMaskPattern.PATTERN111:
                return function(i, j) {
                  return (i * j % 3 + (i + j) % 2) % 2 == 0;
                };
              default:
                throw "bad maskPattern:" + maskPattern;
            }
          };
          _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
            var a = qrPolynomial([1], 0);
            for (var i = 0; i < errorCorrectLength; i += 1) {
              a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0));
            }
            return a;
          };
          _this.getLengthInBits = function(mode, type) {
            if (1 <= type && type < 10) {
              switch (mode) {
                case QRMode.MODE_NUMBER:
                  return 10;
                case QRMode.MODE_ALPHA_NUM:
                  return 9;
                case QRMode.MODE_8BIT_BYTE:
                  return 8;
                case QRMode.MODE_KANJI:
                  return 8;
                default:
                  throw "mode:" + mode;
              }
            } else if (type < 27) {
              switch (mode) {
                case QRMode.MODE_NUMBER:
                  return 12;
                case QRMode.MODE_ALPHA_NUM:
                  return 11;
                case QRMode.MODE_8BIT_BYTE:
                  return 16;
                case QRMode.MODE_KANJI:
                  return 10;
                default:
                  throw "mode:" + mode;
              }
            } else if (type < 41) {
              switch (mode) {
                case QRMode.MODE_NUMBER:
                  return 14;
                case QRMode.MODE_ALPHA_NUM:
                  return 13;
                case QRMode.MODE_8BIT_BYTE:
                  return 16;
                case QRMode.MODE_KANJI:
                  return 12;
                default:
                  throw "mode:" + mode;
              }
            } else {
              throw "type:" + type;
            }
          };
          _this.getLostPoint = function(qrcode4) {
            var moduleCount = qrcode4.getModuleCount();
            var lostPoint = 0;
            for (var row = 0; row < moduleCount; row += 1) {
              for (var col = 0; col < moduleCount; col += 1) {
                var sameCount = 0;
                var dark = qrcode4.isDark(row, col);
                for (var r = -1; r <= 1; r += 1) {
                  if (row + r < 0 || moduleCount <= row + r) {
                    continue;
                  }
                  for (var c = -1; c <= 1; c += 1) {
                    if (col + c < 0 || moduleCount <= col + c) {
                      continue;
                    }
                    if (r == 0 && c == 0) {
                      continue;
                    }
                    if (dark == qrcode4.isDark(row + r, col + c)) {
                      sameCount += 1;
                    }
                  }
                }
                if (sameCount > 5) {
                  lostPoint += 3 + sameCount - 5;
                }
              }
            }
            ;
            for (var row = 0; row < moduleCount - 1; row += 1) {
              for (var col = 0; col < moduleCount - 1; col += 1) {
                var count = 0;
                if (qrcode4.isDark(row, col)) count += 1;
                if (qrcode4.isDark(row + 1, col)) count += 1;
                if (qrcode4.isDark(row, col + 1)) count += 1;
                if (qrcode4.isDark(row + 1, col + 1)) count += 1;
                if (count == 0 || count == 4) {
                  lostPoint += 3;
                }
              }
            }
            for (var row = 0; row < moduleCount; row += 1) {
              for (var col = 0; col < moduleCount - 6; col += 1) {
                if (qrcode4.isDark(row, col) && !qrcode4.isDark(row, col + 1) && qrcode4.isDark(row, col + 2) && qrcode4.isDark(row, col + 3) && qrcode4.isDark(row, col + 4) && !qrcode4.isDark(row, col + 5) && qrcode4.isDark(row, col + 6)) {
                  lostPoint += 40;
                }
              }
            }
            for (var col = 0; col < moduleCount; col += 1) {
              for (var row = 0; row < moduleCount - 6; row += 1) {
                if (qrcode4.isDark(row, col) && !qrcode4.isDark(row + 1, col) && qrcode4.isDark(row + 2, col) && qrcode4.isDark(row + 3, col) && qrcode4.isDark(row + 4, col) && !qrcode4.isDark(row + 5, col) && qrcode4.isDark(row + 6, col)) {
                  lostPoint += 40;
                }
              }
            }
            var darkCount = 0;
            for (var col = 0; col < moduleCount; col += 1) {
              for (var row = 0; row < moduleCount; row += 1) {
                if (qrcode4.isDark(row, col)) {
                  darkCount += 1;
                }
              }
            }
            var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
            lostPoint += ratio * 10;
            return lostPoint;
          };
          return _this;
        })();
        var QRMath = (function() {
          var EXP_TABLE = new Array(256);
          var LOG_TABLE = new Array(256);
          for (var i = 0; i < 8; i += 1) {
            EXP_TABLE[i] = 1 << i;
          }
          for (var i = 8; i < 256; i += 1) {
            EXP_TABLE[i] = EXP_TABLE[i - 4] ^ EXP_TABLE[i - 5] ^ EXP_TABLE[i - 6] ^ EXP_TABLE[i - 8];
          }
          for (var i = 0; i < 255; i += 1) {
            LOG_TABLE[EXP_TABLE[i]] = i;
          }
          var _this = {};
          _this.glog = function(n) {
            if (n < 1) {
              throw "glog(" + n + ")";
            }
            return LOG_TABLE[n];
          };
          _this.gexp = function(n) {
            while (n < 0) {
              n += 255;
            }
            while (n >= 256) {
              n -= 255;
            }
            return EXP_TABLE[n];
          };
          return _this;
        })();
        function qrPolynomial(num, shift) {
          if (typeof num.length == "undefined") {
            throw num.length + "/" + shift;
          }
          var _num = (function() {
            var offset = 0;
            while (offset < num.length && num[offset] == 0) {
              offset += 1;
            }
            var _num2 = new Array(num.length - offset + shift);
            for (var i = 0; i < num.length - offset; i += 1) {
              _num2[i] = num[i + offset];
            }
            return _num2;
          })();
          var _this = {};
          _this.getAt = function(index) {
            return _num[index];
          };
          _this.getLength = function() {
            return _num.length;
          };
          _this.multiply = function(e) {
            var num2 = new Array(_this.getLength() + e.getLength() - 1);
            for (var i = 0; i < _this.getLength(); i += 1) {
              for (var j = 0; j < e.getLength(); j += 1) {
                num2[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i)) + QRMath.glog(e.getAt(j)));
              }
            }
            return qrPolynomial(num2, 0);
          };
          _this.mod = function(e) {
            if (_this.getLength() - e.getLength() < 0) {
              return _this;
            }
            var ratio = QRMath.glog(_this.getAt(0)) - QRMath.glog(e.getAt(0));
            var num2 = new Array(_this.getLength());
            for (var i = 0; i < _this.getLength(); i += 1) {
              num2[i] = _this.getAt(i);
            }
            for (var i = 0; i < e.getLength(); i += 1) {
              num2[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i)) + ratio);
            }
            return qrPolynomial(num2, 0).mod(e);
          };
          return _this;
        }
        ;
        var QRRSBlock = (function() {
          var RS_BLOCK_TABLE = [
            // L
            // M
            // Q
            // H
            // 1
            [1, 26, 19],
            [1, 26, 16],
            [1, 26, 13],
            [1, 26, 9],
            // 2
            [1, 44, 34],
            [1, 44, 28],
            [1, 44, 22],
            [1, 44, 16],
            // 3
            [1, 70, 55],
            [1, 70, 44],
            [2, 35, 17],
            [2, 35, 13],
            // 4
            [1, 100, 80],
            [2, 50, 32],
            [2, 50, 24],
            [4, 25, 9],
            // 5
            [1, 134, 108],
            [2, 67, 43],
            [2, 33, 15, 2, 34, 16],
            [2, 33, 11, 2, 34, 12],
            // 6
            [2, 86, 68],
            [4, 43, 27],
            [4, 43, 19],
            [4, 43, 15],
            // 7
            [2, 98, 78],
            [4, 49, 31],
            [2, 32, 14, 4, 33, 15],
            [4, 39, 13, 1, 40, 14],
            // 8
            [2, 121, 97],
            [2, 60, 38, 2, 61, 39],
            [4, 40, 18, 2, 41, 19],
            [4, 40, 14, 2, 41, 15],
            // 9
            [2, 146, 116],
            [3, 58, 36, 2, 59, 37],
            [4, 36, 16, 4, 37, 17],
            [4, 36, 12, 4, 37, 13],
            // 10
            [2, 86, 68, 2, 87, 69],
            [4, 69, 43, 1, 70, 44],
            [6, 43, 19, 2, 44, 20],
            [6, 43, 15, 2, 44, 16],
            // 11
            [4, 101, 81],
            [1, 80, 50, 4, 81, 51],
            [4, 50, 22, 4, 51, 23],
            [3, 36, 12, 8, 37, 13],
            // 12
            [2, 116, 92, 2, 117, 93],
            [6, 58, 36, 2, 59, 37],
            [4, 46, 20, 6, 47, 21],
            [7, 42, 14, 4, 43, 15],
            // 13
            [4, 133, 107],
            [8, 59, 37, 1, 60, 38],
            [8, 44, 20, 4, 45, 21],
            [12, 33, 11, 4, 34, 12],
            // 14
            [3, 145, 115, 1, 146, 116],
            [4, 64, 40, 5, 65, 41],
            [11, 36, 16, 5, 37, 17],
            [11, 36, 12, 5, 37, 13],
            // 15
            [5, 109, 87, 1, 110, 88],
            [5, 65, 41, 5, 66, 42],
            [5, 54, 24, 7, 55, 25],
            [11, 36, 12, 7, 37, 13],
            // 16
            [5, 122, 98, 1, 123, 99],
            [7, 73, 45, 3, 74, 46],
            [15, 43, 19, 2, 44, 20],
            [3, 45, 15, 13, 46, 16],
            // 17
            [1, 135, 107, 5, 136, 108],
            [10, 74, 46, 1, 75, 47],
            [1, 50, 22, 15, 51, 23],
            [2, 42, 14, 17, 43, 15],
            // 18
            [5, 150, 120, 1, 151, 121],
            [9, 69, 43, 4, 70, 44],
            [17, 50, 22, 1, 51, 23],
            [2, 42, 14, 19, 43, 15],
            // 19
            [3, 141, 113, 4, 142, 114],
            [3, 70, 44, 11, 71, 45],
            [17, 47, 21, 4, 48, 22],
            [9, 39, 13, 16, 40, 14],
            // 20
            [3, 135, 107, 5, 136, 108],
            [3, 67, 41, 13, 68, 42],
            [15, 54, 24, 5, 55, 25],
            [15, 43, 15, 10, 44, 16],
            // 21
            [4, 144, 116, 4, 145, 117],
            [17, 68, 42],
            [17, 50, 22, 6, 51, 23],
            [19, 46, 16, 6, 47, 17],
            // 22
            [2, 139, 111, 7, 140, 112],
            [17, 74, 46],
            [7, 54, 24, 16, 55, 25],
            [34, 37, 13],
            // 23
            [4, 151, 121, 5, 152, 122],
            [4, 75, 47, 14, 76, 48],
            [11, 54, 24, 14, 55, 25],
            [16, 45, 15, 14, 46, 16],
            // 24
            [6, 147, 117, 4, 148, 118],
            [6, 73, 45, 14, 74, 46],
            [11, 54, 24, 16, 55, 25],
            [30, 46, 16, 2, 47, 17],
            // 25
            [8, 132, 106, 4, 133, 107],
            [8, 75, 47, 13, 76, 48],
            [7, 54, 24, 22, 55, 25],
            [22, 45, 15, 13, 46, 16],
            // 26
            [10, 142, 114, 2, 143, 115],
            [19, 74, 46, 4, 75, 47],
            [28, 50, 22, 6, 51, 23],
            [33, 46, 16, 4, 47, 17],
            // 27
            [8, 152, 122, 4, 153, 123],
            [22, 73, 45, 3, 74, 46],
            [8, 53, 23, 26, 54, 24],
            [12, 45, 15, 28, 46, 16],
            // 28
            [3, 147, 117, 10, 148, 118],
            [3, 73, 45, 23, 74, 46],
            [4, 54, 24, 31, 55, 25],
            [11, 45, 15, 31, 46, 16],
            // 29
            [7, 146, 116, 7, 147, 117],
            [21, 73, 45, 7, 74, 46],
            [1, 53, 23, 37, 54, 24],
            [19, 45, 15, 26, 46, 16],
            // 30
            [5, 145, 115, 10, 146, 116],
            [19, 75, 47, 10, 76, 48],
            [15, 54, 24, 25, 55, 25],
            [23, 45, 15, 25, 46, 16],
            // 31
            [13, 145, 115, 3, 146, 116],
            [2, 74, 46, 29, 75, 47],
            [42, 54, 24, 1, 55, 25],
            [23, 45, 15, 28, 46, 16],
            // 32
            [17, 145, 115],
            [10, 74, 46, 23, 75, 47],
            [10, 54, 24, 35, 55, 25],
            [19, 45, 15, 35, 46, 16],
            // 33
            [17, 145, 115, 1, 146, 116],
            [14, 74, 46, 21, 75, 47],
            [29, 54, 24, 19, 55, 25],
            [11, 45, 15, 46, 46, 16],
            // 34
            [13, 145, 115, 6, 146, 116],
            [14, 74, 46, 23, 75, 47],
            [44, 54, 24, 7, 55, 25],
            [59, 46, 16, 1, 47, 17],
            // 35
            [12, 151, 121, 7, 152, 122],
            [12, 75, 47, 26, 76, 48],
            [39, 54, 24, 14, 55, 25],
            [22, 45, 15, 41, 46, 16],
            // 36
            [6, 151, 121, 14, 152, 122],
            [6, 75, 47, 34, 76, 48],
            [46, 54, 24, 10, 55, 25],
            [2, 45, 15, 64, 46, 16],
            // 37
            [17, 152, 122, 4, 153, 123],
            [29, 74, 46, 14, 75, 47],
            [49, 54, 24, 10, 55, 25],
            [24, 45, 15, 46, 46, 16],
            // 38
            [4, 152, 122, 18, 153, 123],
            [13, 74, 46, 32, 75, 47],
            [48, 54, 24, 14, 55, 25],
            [42, 45, 15, 32, 46, 16],
            // 39
            [20, 147, 117, 4, 148, 118],
            [40, 75, 47, 7, 76, 48],
            [43, 54, 24, 22, 55, 25],
            [10, 45, 15, 67, 46, 16],
            // 40
            [19, 148, 118, 6, 149, 119],
            [18, 75, 47, 31, 76, 48],
            [34, 54, 24, 34, 55, 25],
            [20, 45, 15, 61, 46, 16]
          ];
          var qrRSBlock = function(totalCount, dataCount) {
            var _this2 = {};
            _this2.totalCount = totalCount;
            _this2.dataCount = dataCount;
            return _this2;
          };
          var _this = {};
          var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {
            switch (errorCorrectionLevel) {
              case QRErrorCorrectionLevel.L:
                return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
              case QRErrorCorrectionLevel.M:
                return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
              case QRErrorCorrectionLevel.Q:
                return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
              case QRErrorCorrectionLevel.H:
                return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
              default:
                return void 0;
            }
          };
          _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {
            var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);
            if (typeof rsBlock == "undefined") {
              throw "bad rs block @ typeNumber:" + typeNumber + "/errorCorrectionLevel:" + errorCorrectionLevel;
            }
            var length = rsBlock.length / 3;
            var list = [];
            for (var i = 0; i < length; i += 1) {
              var count = rsBlock[i * 3 + 0];
              var totalCount = rsBlock[i * 3 + 1];
              var dataCount = rsBlock[i * 3 + 2];
              for (var j = 0; j < count; j += 1) {
                list.push(qrRSBlock(totalCount, dataCount));
              }
            }
            return list;
          };
          return _this;
        })();
        var qrBitBuffer = function() {
          var _buffer = [];
          var _length = 0;
          var _this = {};
          _this.getBuffer = function() {
            return _buffer;
          };
          _this.getAt = function(index) {
            var bufIndex = Math.floor(index / 8);
            return (_buffer[bufIndex] >>> 7 - index % 8 & 1) == 1;
          };
          _this.put = function(num, length) {
            for (var i = 0; i < length; i += 1) {
              _this.putBit((num >>> length - i - 1 & 1) == 1);
            }
          };
          _this.getLengthInBits = function() {
            return _length;
          };
          _this.putBit = function(bit) {
            var bufIndex = Math.floor(_length / 8);
            if (_buffer.length <= bufIndex) {
              _buffer.push(0);
            }
            if (bit) {
              _buffer[bufIndex] |= 128 >>> _length % 8;
            }
            _length += 1;
          };
          return _this;
        };
        var qrNumber = function(data) {
          var _mode = QRMode.MODE_NUMBER;
          var _data = data;
          var _this = {};
          _this.getMode = function() {
            return _mode;
          };
          _this.getLength = function(buffer) {
            return _data.length;
          };
          _this.write = function(buffer) {
            var data2 = _data;
            var i = 0;
            while (i + 2 < data2.length) {
              buffer.put(strToNum(data2.substring(i, i + 3)), 10);
              i += 3;
            }
            if (i < data2.length) {
              if (data2.length - i == 1) {
                buffer.put(strToNum(data2.substring(i, i + 1)), 4);
              } else if (data2.length - i == 2) {
                buffer.put(strToNum(data2.substring(i, i + 2)), 7);
              }
            }
          };
          var strToNum = function(s) {
            var num = 0;
            for (var i = 0; i < s.length; i += 1) {
              num = num * 10 + chatToNum(s.charAt(i));
            }
            return num;
          };
          var chatToNum = function(c) {
            if ("0" <= c && c <= "9") {
              return c.charCodeAt(0) - "0".charCodeAt(0);
            }
            throw "illegal char :" + c;
          };
          return _this;
        };
        var qrAlphaNum = function(data) {
          var _mode = QRMode.MODE_ALPHA_NUM;
          var _data = data;
          var _this = {};
          _this.getMode = function() {
            return _mode;
          };
          _this.getLength = function(buffer) {
            return _data.length;
          };
          _this.write = function(buffer) {
            var s = _data;
            var i = 0;
            while (i + 1 < s.length) {
              buffer.put(
                getCode(s.charAt(i)) * 45 + getCode(s.charAt(i + 1)),
                11
              );
              i += 2;
            }
            if (i < s.length) {
              buffer.put(getCode(s.charAt(i)), 6);
            }
          };
          var getCode = function(c) {
            if ("0" <= c && c <= "9") {
              return c.charCodeAt(0) - "0".charCodeAt(0);
            } else if ("A" <= c && c <= "Z") {
              return c.charCodeAt(0) - "A".charCodeAt(0) + 10;
            } else {
              switch (c) {
                case " ":
                  return 36;
                case "$":
                  return 37;
                case "%":
                  return 38;
                case "*":
                  return 39;
                case "+":
                  return 40;
                case "-":
                  return 41;
                case ".":
                  return 42;
                case "/":
                  return 43;
                case ":":
                  return 44;
                default:
                  throw "illegal char :" + c;
              }
            }
          };
          return _this;
        };
        var qr8BitByte = function(data) {
          var _mode = QRMode.MODE_8BIT_BYTE;
          var _data = data;
          var _bytes = qrcode3.stringToBytes(data);
          var _this = {};
          _this.getMode = function() {
            return _mode;
          };
          _this.getLength = function(buffer) {
            return _bytes.length;
          };
          _this.write = function(buffer) {
            for (var i = 0; i < _bytes.length; i += 1) {
              buffer.put(_bytes[i], 8);
            }
          };
          return _this;
        };
        var qrKanji = function(data) {
          var _mode = QRMode.MODE_KANJI;
          var _data = data;
          var stringToBytes = qrcode3.stringToBytesFuncs["SJIS"];
          if (!stringToBytes) {
            throw "sjis not supported.";
          }
          !(function(c, code) {
            var test = stringToBytes(c);
            if (test.length != 2 || (test[0] << 8 | test[1]) != code) {
              throw "sjis not supported.";
            }
          })("\u53CB", 38726);
          var _bytes = stringToBytes(data);
          var _this = {};
          _this.getMode = function() {
            return _mode;
          };
          _this.getLength = function(buffer) {
            return ~~(_bytes.length / 2);
          };
          _this.write = function(buffer) {
            var data2 = _bytes;
            var i = 0;
            while (i + 1 < data2.length) {
              var c = (255 & data2[i]) << 8 | 255 & data2[i + 1];
              if (33088 <= c && c <= 40956) {
                c -= 33088;
              } else if (57408 <= c && c <= 60351) {
                c -= 49472;
              } else {
                throw "illegal char at " + (i + 1) + "/" + c;
              }
              c = (c >>> 8 & 255) * 192 + (c & 255);
              buffer.put(c, 13);
              i += 2;
            }
            if (i < data2.length) {
              throw "illegal char at " + (i + 1);
            }
          };
          return _this;
        };
        var byteArrayOutputStream = function() {
          var _bytes = [];
          var _this = {};
          _this.writeByte = function(b) {
            _bytes.push(b & 255);
          };
          _this.writeShort = function(i) {
            _this.writeByte(i);
            _this.writeByte(i >>> 8);
          };
          _this.writeBytes = function(b, off, len) {
            off = off || 0;
            len = len || b.length;
            for (var i = 0; i < len; i += 1) {
              _this.writeByte(b[i + off]);
            }
          };
          _this.writeString = function(s) {
            for (var i = 0; i < s.length; i += 1) {
              _this.writeByte(s.charCodeAt(i));
            }
          };
          _this.toByteArray = function() {
            return _bytes;
          };
          _this.toString = function() {
            var s = "";
            s += "[";
            for (var i = 0; i < _bytes.length; i += 1) {
              if (i > 0) {
                s += ",";
              }
              s += _bytes[i];
            }
            s += "]";
            return s;
          };
          return _this;
        };
        var base64EncodeOutputStream = function() {
          var _buffer = 0;
          var _buflen = 0;
          var _length = 0;
          var _base64 = "";
          var _this = {};
          var writeEncoded = function(b) {
            _base64 += String.fromCharCode(encode(b & 63));
          };
          var encode = function(n) {
            if (n < 0) {
            } else if (n < 26) {
              return 65 + n;
            } else if (n < 52) {
              return 97 + (n - 26);
            } else if (n < 62) {
              return 48 + (n - 52);
            } else if (n == 62) {
              return 43;
            } else if (n == 63) {
              return 47;
            }
            throw "n:" + n;
          };
          _this.writeByte = function(n) {
            _buffer = _buffer << 8 | n & 255;
            _buflen += 8;
            _length += 1;
            while (_buflen >= 6) {
              writeEncoded(_buffer >>> _buflen - 6);
              _buflen -= 6;
            }
          };
          _this.flush = function() {
            if (_buflen > 0) {
              writeEncoded(_buffer << 6 - _buflen);
              _buffer = 0;
              _buflen = 0;
            }
            if (_length % 3 != 0) {
              var padlen = 3 - _length % 3;
              for (var i = 0; i < padlen; i += 1) {
                _base64 += "=";
              }
            }
          };
          _this.toString = function() {
            return _base64;
          };
          return _this;
        };
        var base64DecodeInputStream = function(str) {
          var _str = str;
          var _pos = 0;
          var _buffer = 0;
          var _buflen = 0;
          var _this = {};
          _this.read = function() {
            while (_buflen < 8) {
              if (_pos >= _str.length) {
                if (_buflen == 0) {
                  return -1;
                }
                throw "unexpected end of file./" + _buflen;
              }
              var c = _str.charAt(_pos);
              _pos += 1;
              if (c == "=") {
                _buflen = 0;
                return -1;
              } else if (c.match(/^\s$/)) {
                continue;
              }
              _buffer = _buffer << 6 | decode(c.charCodeAt(0));
              _buflen += 6;
            }
            var n = _buffer >>> _buflen - 8 & 255;
            _buflen -= 8;
            return n;
          };
          var decode = function(c) {
            if (65 <= c && c <= 90) {
              return c - 65;
            } else if (97 <= c && c <= 122) {
              return c - 97 + 26;
            } else if (48 <= c && c <= 57) {
              return c - 48 + 52;
            } else if (c == 43) {
              return 62;
            } else if (c == 47) {
              return 63;
            } else {
              throw "c:" + c;
            }
          };
          return _this;
        };
        var gifImage = function(width, height) {
          var _width = width;
          var _height = height;
          var _data = new Array(width * height);
          var _this = {};
          _this.setPixel = function(x, y, pixel) {
            _data[y * _width + x] = pixel;
          };
          _this.write = function(out) {
            out.writeString("GIF87a");
            out.writeShort(_width);
            out.writeShort(_height);
            out.writeByte(128);
            out.writeByte(0);
            out.writeByte(0);
            out.writeByte(0);
            out.writeByte(0);
            out.writeByte(0);
            out.writeByte(255);
            out.writeByte(255);
            out.writeByte(255);
            out.writeString(",");
            out.writeShort(0);
            out.writeShort(0);
            out.writeShort(_width);
            out.writeShort(_height);
            out.writeByte(0);
            var lzwMinCodeSize = 2;
            var raster = getLZWRaster(lzwMinCodeSize);
            out.writeByte(lzwMinCodeSize);
            var offset = 0;
            while (raster.length - offset > 255) {
              out.writeByte(255);
              out.writeBytes(raster, offset, 255);
              offset += 255;
            }
            out.writeByte(raster.length - offset);
            out.writeBytes(raster, offset, raster.length - offset);
            out.writeByte(0);
            out.writeString(";");
          };
          var bitOutputStream = function(out) {
            var _out = out;
            var _bitLength = 0;
            var _bitBuffer = 0;
            var _this2 = {};
            _this2.write = function(data, length) {
              if (data >>> length != 0) {
                throw "length over";
              }
              while (_bitLength + length >= 8) {
                _out.writeByte(255 & (data << _bitLength | _bitBuffer));
                length -= 8 - _bitLength;
                data >>>= 8 - _bitLength;
                _bitBuffer = 0;
                _bitLength = 0;
              }
              _bitBuffer = data << _bitLength | _bitBuffer;
              _bitLength = _bitLength + length;
            };
            _this2.flush = function() {
              if (_bitLength > 0) {
                _out.writeByte(_bitBuffer);
              }
            };
            return _this2;
          };
          var getLZWRaster = function(lzwMinCodeSize) {
            var clearCode = 1 << lzwMinCodeSize;
            var endCode = (1 << lzwMinCodeSize) + 1;
            var bitLength = lzwMinCodeSize + 1;
            var table = lzwTable();
            for (var i = 0; i < clearCode; i += 1) {
              table.add(String.fromCharCode(i));
            }
            table.add(String.fromCharCode(clearCode));
            table.add(String.fromCharCode(endCode));
            var byteOut = byteArrayOutputStream();
            var bitOut = bitOutputStream(byteOut);
            bitOut.write(clearCode, bitLength);
            var dataIndex = 0;
            var s = String.fromCharCode(_data[dataIndex]);
            dataIndex += 1;
            while (dataIndex < _data.length) {
              var c = String.fromCharCode(_data[dataIndex]);
              dataIndex += 1;
              if (table.contains(s + c)) {
                s = s + c;
              } else {
                bitOut.write(table.indexOf(s), bitLength);
                if (table.size() < 4095) {
                  if (table.size() == 1 << bitLength) {
                    bitLength += 1;
                  }
                  table.add(s + c);
                }
                s = c;
              }
            }
            bitOut.write(table.indexOf(s), bitLength);
            bitOut.write(endCode, bitLength);
            bitOut.flush();
            return byteOut.toByteArray();
          };
          var lzwTable = function() {
            var _map = {};
            var _size = 0;
            var _this2 = {};
            _this2.add = function(key) {
              if (_this2.contains(key)) {
                throw "dup key:" + key;
              }
              _map[key] = _size;
              _size += 1;
            };
            _this2.size = function() {
              return _size;
            };
            _this2.indexOf = function(key) {
              return _map[key];
            };
            _this2.contains = function(key) {
              return typeof _map[key] != "undefined";
            };
            return _this2;
          };
          return _this;
        };
        var createDataURL = function(width, height, getPixel) {
          var gif = gifImage(width, height);
          for (var y = 0; y < height; y += 1) {
            for (var x = 0; x < width; x += 1) {
              gif.setPixel(x, y, getPixel(x, y));
            }
          }
          var b = byteArrayOutputStream();
          gif.write(b);
          var base64 = base64EncodeOutputStream();
          var bytes = b.toByteArray();
          for (var i = 0; i < bytes.length; i += 1) {
            base64.writeByte(bytes[i]);
          }
          base64.flush();
          return "data:image/gif;base64," + base64;
        };
        return qrcode3;
      })();
      !(function() {
        qrcode2.stringToBytesFuncs["UTF-8"] = function(s) {
          function toUTF8Array(str) {
            var utf8 = [];
            for (var i = 0; i < str.length; i++) {
              var charcode = str.charCodeAt(i);
              if (charcode < 128) utf8.push(charcode);
              else if (charcode < 2048) {
                utf8.push(
                  192 | charcode >> 6,
                  128 | charcode & 63
                );
              } else if (charcode < 55296 || charcode >= 57344) {
                utf8.push(
                  224 | charcode >> 12,
                  128 | charcode >> 6 & 63,
                  128 | charcode & 63
                );
              } else {
                i++;
                charcode = 65536 + ((charcode & 1023) << 10 | str.charCodeAt(i) & 1023);
                utf8.push(
                  240 | charcode >> 18,
                  128 | charcode >> 12 & 63,
                  128 | charcode >> 6 & 63,
                  128 | charcode & 63
                );
              }
            }
            return utf8;
          }
          return toUTF8Array(s);
        };
      })();
      (function(factory) {
        if (typeof define === "function" && define.amd) {
          define([], factory);
        } else if (typeof exports === "object") {
          module.exports = factory();
        }
      })(function() {
        return qrcode2;
      });
    }
  });

  // src/frontend/components/aqua-share-export.ts
  var import_qrcode_generator = __toESM(require_qrcode(), 1);

  // src/shared/readme-theme.ts
  var PROBLEM_MILESTONE_TIERS = [1, 10, 25, 50, 100, 250, 500, 1e3, 2500, 5e3, 1e4];
  var README_SIZE_BUDGET_BYTES = 200 * 1024;

  // src/shared/share-messages.ts
  function getNextSolutionMilestone(solved) {
    const safeSolved = Math.max(0, Math.floor(Number.isFinite(solved) ? solved : 0));
    return PROBLEM_MILESTONE_TIERS.find((tier) => tier > safeSolved);
  }
  function formatDays(days) {
    const n = Math.max(0, Math.floor(Number.isFinite(days) ? days : 0));
    return `${n} ${n === 1 ? "day" : "days"}`;
  }
  function formatMilestoneLabel(solved) {
    const next = getNextSolutionMilestone(solved);
    if (!next) return "All current milestones reached";
    return next === 1 ? "Solve your first problem" : `Solve ${next.toLocaleString()} problems`;
  }
  function formatNextGoal(solved, currentStreak) {
    const streak = Math.max(0, Math.floor(Number.isFinite(currentStreak) ? currentStreak : 0));
    if (streak === 0) return "Start your 1-day streak";
    return formatMilestoneLabel(solved);
  }

  // src/frontend/components/aqua-share-export.ts
  var EXPORT_TEMPLATE_VERSION = "v5";
  var cachedKey = "";
  var cachedResult = null;
  function buildSocialImageFilename(login, isoDate) {
    const safeLogin = (login || "aqua-coder").toLowerCase().replace(/[^a-z0-9-_]+/g, "-").replace(/^-+|-+$/g, "") || "aqua-coder";
    const safeDate = (isoDate || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)).replace(/[^0-9-]/g, "");
    return `aqua-coding-journey-${safeLogin}-${safeDate}.png`;
  }
  function loadImage(src) {
    if (!src) return Promise.resolve(null);
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      const timer = window.setTimeout(() => resolve(null), 4e3);
      img.onload = () => {
        window.clearTimeout(timer);
        resolve(img);
      };
      img.onerror = () => {
        window.clearTimeout(timer);
        resolve(null);
      };
      img.src = src;
    });
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }
  function drawLaurel(ctx, cx, cy, side) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(side, 1);
    ctx.strokeStyle = "rgba(103, 232, 249, 0.78)";
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, 138, Math.PI * 0.68, Math.PI * 1.32);
    ctx.stroke();
    const angles = [0.75, 0.86, 0.97, 1.08, 1.19, 1.29];
    for (const a of angles) {
      const rad = Math.PI * a;
      const lx = Math.cos(rad) * 138;
      const ly = Math.sin(rad) * 138;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rad - Math.PI * 0.56);
      const leafGrad = ctx.createLinearGradient(0, 0, -28, 0);
      leafGrad.addColorStop(0, "#0ea5e9");
      leafGrad.addColorStop(1, "#a5f3fc");
      ctx.fillStyle = leafGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-12, -10, -29, -2);
      ctx.quadraticCurveTo(-13, 8, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rad + Math.PI * 0.42);
      const innerGrad = ctx.createLinearGradient(0, 0, -22, 0);
      innerGrad.addColorStop(0, "#0284c7");
      innerGrad.addColorStop(1, "#67e8f9");
      ctx.fillStyle = innerGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-10, -8, -23, -1);
      ctx.quadraticCurveTo(-10, 6, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  function drawFlame(ctx, cx, cy, active) {
    ctx.save();
    ctx.translate(cx - 22, cy - 26);
    ctx.scale(1.22, 1.22);
    const outer = ctx.createLinearGradient(18, 2, 18, 40);
    outer.addColorStop(0, active ? "#fde047" : "#cbd5e1");
    outer.addColorStop(0.5, active ? "#fb923c" : "#94a3b8");
    outer.addColorStop(1, active ? "#dc2626" : "#475569");
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.moveTo(18.6, 2.5);
    ctx.bezierCurveTo(19.2, 7.9, 16.8, 11.4, 14.1, 13.9);
    ctx.bezierCurveTo(13.7, 11.8, 12.8, 10, 11.3, 8.6);
    ctx.bezierCurveTo(7.2, 13, 4.5, 18.4, 4.5, 24.4);
    ctx.bezierCurveTo(4.5, 32.6, 10.6, 39, 18, 39);
    ctx.bezierCurveTo(25.4, 39, 31.5, 32.6, 31.5, 24.4);
    ctx.bezierCurveTo(31.5, 17.2, 26.8, 10.2, 18.6, 2.5);
    ctx.closePath();
    ctx.fill();
    const inner = ctx.createLinearGradient(18, 15, 18, 36);
    inner.addColorStop(0, active ? "#fef9c3" : "#e2e8f0");
    inner.addColorStop(1, active ? "#f97316" : "#64748b");
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.ellipse(18, 27.5, 6.2, 8.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  function drawCodeCheck(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx - 20, cy - 20);
    ctx.scale(1.65, 1.65);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(7, 8);
    ctx.lineTo(3, 12);
    ctx.lineTo(7, 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(17, 8);
    ctx.lineTo(21, 12);
    ctx.lineTo(17, 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(9.5, 12.5);
    ctx.lineTo(11.3, 14.3);
    ctx.lineTo(15, 10.2);
    ctx.stroke();
    ctx.restore();
  }
  function drawTrophy(ctx, cx, cy, color = "#facc15", scale = 1.6) {
    ctx.save();
    ctx.translate(cx - 12 * scale, cy - 12 * scale);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(6, 3);
    ctx.lineTo(18, 3);
    ctx.lineTo(18, 9);
    ctx.arc(12, 9, 6, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(10.5, 15, 3, 4);
    ctx.fillRect(7, 19, 10, 2.2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(5.5, 7.5, 2.6, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(18.5, 7.5, 2.6, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
    ctx.restore();
  }
  function drawTarget(ctx, cx, cy) {
    ctx.save();
    ctx.strokeStyle = "#c4b5fd";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#a78bfa";
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#ede9fe";
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx + 15, cy - 15);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.moveTo(cx + 15, cy - 15);
    ctx.lineTo(cx + 15, cy - 8);
    ctx.lineTo(cx + 8, cy - 15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  function drawShieldCheck(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx - 10, cy - 10);
    ctx.scale(0.84, 0.84);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(12, 2);
    ctx.lineTo(20, 5);
    ctx.lineTo(20, 12);
    ctx.quadraticCurveTo(20, 18, 12, 22);
    ctx.quadraticCurveTo(4, 18, 4, 12);
    ctx.lineTo(4, 5);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8.5, 12);
    ctx.lineTo(11, 14.5);
    ctx.lineTo(15.5, 9.5);
    ctx.stroke();
    ctx.restore();
  }
  function drawBan(ctx, cx, cy) {
    ctx.save();
    ctx.strokeStyle = "#fb7185";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 6.3, cy - 6.3);
    ctx.lineTo(cx + 6.3, cy + 6.3);
    ctx.stroke();
    ctx.restore();
  }
  function drawEyeOff(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx - 10, cy - 10);
    ctx.scale(0.84, 0.84);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(3, 12);
    ctx.quadraticCurveTo(12, 4, 21, 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(3, 12);
    ctx.quadraticCurveTo(12, 20, 21, 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, 12, 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, 4);
    ctx.lineTo(20, 20);
    ctx.stroke();
    ctx.restore();
  }
  function drawGitHubMark(ctx, cx, cy, r, color = "#f8fafc") {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#06243a";
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.14, r * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.42, cy - r * 0.18);
    ctx.lineTo(cx - r * 0.25, cy - r * 0.62);
    ctx.lineTo(cx - r * 0.05, cy - r * 0.24);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.42, cy - r * 0.18);
    ctx.lineTo(cx + r * 0.25, cy - r * 0.62);
    ctx.lineTo(cx + r * 0.05, cy - r * 0.24);
    ctx.fill();
    ctx.fillRect(cx - r * 0.18, cy + r * 0.42, r * 0.36, r * 0.6);
    ctx.restore();
  }
  function drawChromeLogo(ctx, cx, cy, r) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 6, Math.PI / 2);
    ctx.lineTo(cx, cy);
    ctx.closePath();
    ctx.fillStyle = "#facc15";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI / 2, Math.PI * 7 / 6);
    ctx.lineTo(cx, cy);
    ctx.closePath();
    ctx.fillStyle = "#22c55e";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 7 / 6, Math.PI * 11 / 6);
    ctx.lineTo(cx, cy);
    ctx.closePath();
    ctx.fillStyle = "#ef4444";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.48, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.38, 0, Math.PI * 2);
    ctx.fillStyle = "#2563eb";
    ctx.fill();
    ctx.restore();
  }
  async function renderAquaSocialImage(snapshot) {
    const key = JSON.stringify({
      v: EXPORT_TEMPLATE_VERSION,
      l: snapshot.login,
      a: snapshot.avatarUrl ?? "",
      s: snapshot.solved,
      c: snapshot.currentStreak,
      b: snapshot.longestStreak,
      q: snapshot.qrUrl,
      d: snapshot.snapshotDate
    });
    if (cachedKey === key && cachedResult) return cachedResult;
    const size = 1080;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    const [logoImg, iconImg, avatarImg] = await Promise.all([
      loadImage("images/brand/aqua-logo.png"),
      loadImage("assets/icons/icon128.png"),
      loadImage(snapshot.avatarUrl)
    ]);
    const bg = ctx.createLinearGradient(0, 0, size, size);
    bg.addColorStop(0, "#041f38");
    bg.addColorStop(0.5, "#031122");
    bg.addColorStop(1, "#062c4d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);
    const glowTop = ctx.createRadialGradient(540, 110, 40, 540, 110, 520);
    glowTop.addColorStop(0, "rgba(14, 165, 233, 0.32)");
    glowTop.addColorStop(1, "rgba(14, 165, 233, 0)");
    ctx.fillStyle = glowTop;
    ctx.fillRect(0, 0, size, size);
    const glowBottom = ctx.createRadialGradient(540, 1020, 60, 540, 1020, 560);
    glowBottom.addColorStop(0, "rgba(34, 211, 238, 0.30)");
    glowBottom.addColorStop(1, "rgba(34, 211, 238, 0)");
    ctx.fillStyle = glowBottom;
    ctx.fillRect(0, 0, size, size);
    const rays = [
      [220, 420, 0.08],
      [380, 560, 0.11],
      [540, 740, 0.13],
      [700, 900, 0.09],
      [860, 1020, 0.06]
    ];
    for (const [topX, botX, alpha] of rays) {
      ctx.save();
      const rg = ctx.createLinearGradient(topX, 0, botX, 620);
      rg.addColorStop(0, `rgba(103, 232, 249, ${alpha})`);
      rg.addColorStop(1, "rgba(103, 232, 249, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(topX - 24, 0);
      ctx.lineTo(topX + 24, 0);
      ctx.lineTo(botX + 110, 660);
      ctx.lineTo(botX - 110, 660);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    const waveLayers = [
      { y: 925, cp1y: 845, cp2y: 995, endY: 890, top: "rgba(14, 165, 233, 0.32)", bot: "rgba(4, 28, 52, 0.08)", crest: "rgba(125, 211, 252, 0.38)" },
      { y: 965, cp1y: 910, cp2y: 1030, endY: 940, top: "rgba(34, 211, 238, 0.30)", bot: "rgba(4, 28, 52, 0.12)", crest: "rgba(165, 243, 252, 0.50)" },
      { y: 1005, cp1y: 965, cp2y: 1045, endY: 985, top: "rgba(56, 189, 248, 0.34)", bot: "rgba(3, 18, 36, 0.25)", crest: "rgba(224, 242, 254, 0.58)" }
    ];
    for (const w of waveLayers) {
      ctx.save();
      const wg = ctx.createLinearGradient(0, w.y - 60, 0, 1080);
      wg.addColorStop(0, w.top);
      wg.addColorStop(1, w.bot);
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(0, w.y);
      ctx.bezierCurveTo(260, w.cp1y, 520, w.cp2y, 780, w.endY + 25);
      ctx.bezierCurveTo(940, w.endY - 10, 1020, w.endY + 10, 1080, w.endY);
      ctx.lineTo(1080, 1080);
      ctx.lineTo(0, 1080);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = w.crest;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, w.y);
      ctx.bezierCurveTo(260, w.cp1y, 520, w.cp2y, 780, w.endY + 25);
      ctx.bezierCurveTo(940, w.endY - 10, 1020, w.endY + 10, 1080, w.endY);
      ctx.stroke();
      ctx.restore();
    }
    const droplets = [
      [88, 170, 9],
      [992, 190, 7],
      [66, 680, 8],
      [1018, 740, 10],
      [998, 835, 6],
      [122, 860, 6]
    ];
    for (const [dx, dy, dr] of droplets) {
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(125, 211, 252, 0.25)";
      ctx.fill();
      ctx.strokeStyle = "rgba(186, 230, 253, 0.5)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    if (logoImg) {
      const logoH = 72;
      const logoW = logoImg.width / Math.max(1, logoImg.height) * logoH;
      ctx.drawImage(logoImg, (size - logoW) / 2, 42, logoW, logoH);
    } else {
      ctx.fillStyle = "#22d3ee";
      ctx.font = "italic 900 58px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Aqua", size / 2, 98);
    }
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "500 22px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("\u2014  Coding Journey  \u2014", size / 2, 144);
    ctx.font = "italic 900 62px system-ui, sans-serif";
    const myW = ctx.measureText("My Coding ").width;
    const prW = ctx.measureText("Progress").width;
    const hs = (size - (myW + prW)) / 2;
    ctx.textAlign = "left";
    ctx.fillStyle = "#f8fafc";
    ctx.fillText("My Coding ", hs, 224);
    const pg = ctx.createLinearGradient(hs + myW, 0, hs + myW + prW, 0);
    pg.addColorStop(0, "#67e8f9");
    pg.addColorStop(1, "#0ea5e9");
    ctx.fillStyle = pg;
    ctx.fillText("Progress", hs + myW, 224);
    ctx.textAlign = "center";
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "italic 500 24px system-ui, sans-serif";
    ctx.fillText("Building consistency, one problem at a time!", size / 2, 266);
    const avCx = 230, avCy = 428, avR = 104;
    drawLaurel(ctx, avCx, avCy, -1);
    drawLaurel(ctx, avCx, avCy, 1);
    const ringGrad = ctx.createLinearGradient(avCx - avR, avCy - avR, avCx + avR, avCy + avR);
    ringGrad.addColorStop(0, "#67e8f9");
    ringGrad.addColorStop(0.5, "#0284c7");
    ringGrad.addColorStop(1, "#22d3ee");
    ctx.save();
    ctx.shadowColor = "rgba(34, 211, 238, 0.6)";
    ctx.shadowBlur = 26;
    ctx.beginPath();
    ctx.arc(avCx, avCy, avR + 8, 0, Math.PI * 2);
    ctx.fillStyle = ringGrad;
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = "rgba(224, 242, 254, 0.85)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(avCx, avCy, avR + 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.arc(avCx, avCy, avR, 0, Math.PI * 2);
    ctx.clip();
    if (avatarImg) ctx.drawImage(avatarImg, avCx - avR, avCy - avR, avR * 2, avR * 2);
    else {
      ctx.fillStyle = "#0f2942";
      ctx.fillRect(avCx - avR, avCy - avR, avR * 2, avR * 2);
      ctx.fillStyle = "#e0f2fe";
      ctx.font = "800 68px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText((snapshot.login || "AQ").slice(0, 2).toUpperCase(), avCx, avCy + 24);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(avCx + 76, avCy + 76, 26, 0, Math.PI * 2);
    ctx.fillStyle = "#061b30";
    ctx.fill();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.stroke();
    drawGitHubMark(ctx, avCx + 76, avCy + 76, 16, "#f8fafc");
    const pillText = `@${snapshot.login}`;
    ctx.font = "700 24px system-ui, sans-serif";
    const namePillW = Math.min(350, Math.max(220, ctx.measureText(pillText).width + 52));
    const namePillX = avCx - namePillW / 2, namePillY = 568;
    rr(ctx, namePillX, namePillY, namePillW, 54, 27);
    ctx.fillStyle = "rgba(8, 47, 73, 0.72)";
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#f8fafc";
    ctx.textAlign = "center";
    ctx.fillText(pillText, avCx, namePillY + 35, namePillW - 28);
    const rx = 430, rw = 576, active = snapshot.currentStreak > 0;
    ctx.save();
    if (active) {
      ctx.shadowColor = "rgba(251, 191, 36, 0.52)";
      ctx.shadowBlur = 22;
    }
    rr(ctx, rx, 322, rw, 84, 42);
    const sg = ctx.createLinearGradient(rx, 322, rx + rw, 406);
    if (active) {
      sg.addColorStop(0, "rgba(120, 53, 15, 0.82)");
      sg.addColorStop(0.5, "rgba(180, 83, 9, 0.62)");
      sg.addColorStop(1, "rgba(120, 53, 15, 0.78)");
    } else {
      sg.addColorStop(0, "rgba(30, 41, 59, 0.72)");
      sg.addColorStop(1, "rgba(15, 23, 42, 0.72)");
    }
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.restore();
    rr(ctx, rx, 322, rw, 84, 42);
    ctx.strokeStyle = active ? "#fbbf24" : "rgba(148, 163, 184, 0.55)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    drawFlame(ctx, rx + 128, 364, active);
    ctx.fillStyle = active ? "#fde047" : "#cbd5e1";
    ctx.font = "800 38px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`${snapshot.currentStreak}-Day Streak`, rx + 168, 377);
    const tileGap = 18, tileW = (rw - tileGap) / 2, tileY = 428, tileH = 122;
    ctx.save();
    ctx.shadowColor = "rgba(56, 189, 248, 0.36)";
    ctx.shadowBlur = 18;
    rr(ctx, rx, tileY, tileW, tileH, 22);
    const ctg = ctx.createLinearGradient(rx, tileY, rx + tileW, tileY + tileH);
    ctg.addColorStop(0, "rgba(8, 47, 73, 0.82)");
    ctg.addColorStop(1, "rgba(14, 116, 144, 0.42)");
    ctx.fillStyle = ctg;
    ctx.fill();
    ctx.restore();
    rr(ctx, rx, tileY, tileW, tileH, 22);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
    ctx.lineWidth = 2;
    ctx.stroke();
    drawCodeCheck(ctx, rx + 76, tileY + 48);
    ctx.fillStyle = "#67e8f9";
    ctx.font = "800 44px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(snapshot.solved.toLocaleString(), rx + 114, tileY + 62);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 20px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Problems Solved", rx + tileW / 2, tileY + 98);
    const bx = rx + tileW + tileGap;
    ctx.save();
    ctx.shadowColor = "rgba(251, 191, 36, 0.34)";
    ctx.shadowBlur = 18;
    rr(ctx, bx, tileY, tileW, tileH, 22);
    const gtg = ctx.createLinearGradient(bx, tileY, bx + tileW, tileY + tileH);
    gtg.addColorStop(0, "rgba(113, 63, 18, 0.62)");
    gtg.addColorStop(1, "rgba(180, 83, 9, 0.32)");
    ctx.fillStyle = gtg;
    ctx.fill();
    ctx.restore();
    rr(ctx, bx, tileY, tileW, tileH, 22);
    ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
    ctx.lineWidth = 2;
    ctx.stroke();
    drawTrophy(ctx, bx + 54, tileY + 48, "#facc15", 1.4);
    ctx.fillStyle = "#fde047";
    ctx.font = "800 38px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(formatDays(snapshot.longestStreak), bx + 84, tileY + 60);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 20px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Best Streak", bx + tileW / 2, tileY + 98);
    const goalText = formatNextGoal(snapshot.solved, snapshot.currentStreak);
    ctx.save();
    ctx.shadowColor = "rgba(139, 92, 246, 0.48)";
    ctx.shadowBlur = 18;
    rr(ctx, rx, 570, rw, 56, 28);
    const gg = ctx.createLinearGradient(rx, 570, rx + rw, 570);
    gg.addColorStop(0, "rgba(88, 28, 135, 0.85)");
    gg.addColorStop(1, "rgba(109, 40, 217, 0.68)");
    ctx.fillStyle = gg;
    ctx.fill();
    ctx.restore();
    rr(ctx, rx, 570, rw, 56, 28);
    ctx.strokeStyle = "rgba(196, 181, 253, 0.88)";
    ctx.lineWidth = 2;
    ctx.stroke();
    drawTarget(ctx, rx + 42, 598);
    ctx.font = "700 23px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#f8fafc";
    const ngPrefix = "Next goal: ";
    const ngPw = ctx.measureText(ngPrefix).width;
    ctx.fillText(ngPrefix, rx + 72, 606);
    ctx.fillStyle = "#fde047";
    ctx.fillText(goalText, rx + 72 + ngPw, 606, rw - 92 - ngPw);
    const fsX = 72, fsY = 666, fsW = size - 144, fsH = 82;
    rr(ctx, fsX, fsY, fsW, fsH, 41);
    ctx.fillStyle = "rgba(8, 47, 73, 0.55)";
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();
    const colW = fsW / 3;
    ctx.font = "700 22px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#e0f2fe";
    ctx.fillText("Sync Solutions", fsX + 86, fsY + 49);
    ctx.fillText("Save to GitHub", fsX + colW + 86, fsY + 49);
    ctx.fillText("Track Progress", fsX + colW * 2 + 86, fsY + 49);
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.moveTo(fsX + 58, fsY + 26);
    ctx.lineTo(fsX + 44, fsY + 44);
    ctx.lineTo(fsX + 54, fsY + 44);
    ctx.lineTo(fsX + 50, fsY + 58);
    ctx.lineTo(fsX + 66, fsY + 38);
    ctx.lineTo(fsX + 56, fsY + 38);
    ctx.closePath();
    ctx.fill();
    drawGitHubMark(ctx, fsX + colW + 54, fsY + 41, 14, "#f8fafc");
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(fsX + colW * 2 + 40, fsY + 51);
    ctx.lineTo(fsX + colW * 2 + 52, fsY + 39);
    ctx.lineTo(fsX + colW * 2 + 60, fsY + 46);
    ctx.lineTo(fsX + colW * 2 + 72, fsY + 32);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(fsX + colW * 2 + 64, fsY + 32);
    ctx.lineTo(fsX + colW * 2 + 72, fsY + 32);
    ctx.lineTo(fsX + colW * 2 + 72, fsY + 40);
    ctx.stroke();
    for (let i = 1; i <= 2; i++) {
      ctx.strokeStyle = "rgba(125, 211, 252, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(fsX + colW * i, fsY + 20);
      ctx.lineTo(fsX + colW * i, fsY + fsH - 20);
      ctx.stroke();
    }
    ctx.textAlign = "left";
    ctx.fillStyle = "#f8fafc";
    ctx.font = "italic 800 40px system-ui, sans-serif";
    ctx.fillText("Solve More. Code More.", 92, 822);
    ctx.fillStyle = "#67e8f9";
    ctx.fillText("Manage Less.", 92, 870);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 20px system-ui, sans-serif";
    ctx.textAlign = "left";
    drawShieldCheck(ctx, 102, 916);
    ctx.fillText("Free", 120, 922);
    ctx.fillStyle = "rgba(148, 163, 184, 0.5)";
    ctx.fillRect(184, 906, 1.5, 20);
    drawBan(ctx, 214, 916);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText("Ad-free", 234, 922);
    ctx.fillStyle = "rgba(148, 163, 184, 0.5)";
    ctx.fillRect(326, 906, 1.5, 20);
    drawEyeOff(ctx, 356, 916);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText("Tracker-free", 376, 922);
    const qrBoxSize = 186, qrX = 766, qrY = 762;
    ctx.save();
    ctx.shadowColor = "rgba(34, 211, 238, 0.48)";
    ctx.shadowBlur = 22;
    rr(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 24);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();
    rr(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 24);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 4;
    ctx.stroke();
    const qr = (0, import_qrcode_generator.default)(0, "H");
    qr.addData(snapshot.qrUrl);
    qr.make();
    const count = qr.getModuleCount();
    const quietModules = 4;
    const modulePixels = Math.max(1, Math.floor(qrBoxSize / (count + quietModules * 2)));
    const gridSize = modulePixels * (count + quietModules * 2);
    const gridX = Math.round(qrX + (qrBoxSize - gridSize) / 2);
    const gridY = Math.round(qrY + (qrBoxSize - gridSize) / 2);
    const innerPad = quietModules * modulePixels;
    ctx.fillStyle = "#06243a";
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) ctx.fillRect(gridX + innerPad + c * modulePixels, gridY + innerPad + r * modulePixels, modulePixels, modulePixels);
      }
    }
    const density = count / qrBoxSize;
    const emb = density < 0.25 ? 24 : density < 0.31 ? 14 : 0;
    if (iconImg && emb >= modulePixels * 3) {
      const ex = qrX + (qrBoxSize - emb) / 2, ey = qrY + (qrBoxSize - emb) / 2;
      rr(ctx, ex - 3, ey - 3, emb + 6, emb + 6, 8);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.drawImage(iconImg, ex, ey, emb, emb);
    }
    ctx.textAlign = "center";
    ctx.fillStyle = "#e0f2fe";
    ctx.font = "italic 600 18px system-ui, sans-serif";
    ctx.fillText("Scan to discover Aqua", qrX + qrBoxSize / 2, qrY + qrBoxSize + 28);
    const bdgX = 240, bdgY = 986, bdgW = 540, bdgH = 66;
    rr(ctx, bdgX, bdgY, bdgW, bdgH, 33);
    ctx.fillStyle = "rgba(6, 30, 56, 0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.72)";
    ctx.lineWidth = 2;
    ctx.stroke();
    drawChromeLogo(ctx, bdgX + 54, bdgY + 33, 21);
    ctx.textAlign = "left";
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 23px system-ui, sans-serif";
    ctx.fillText("Get Aqua by TechBoy", bdgX + 94, bdgY + 30);
    ctx.fillStyle = "#bae6fd";
    ctx.font = "500 16px system-ui, sans-serif";
    ctx.fillText("Available on Chrome Web Store", bdgX + 94, bdgY + 52);
    ctx.textAlign = "right";
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "500 19px system-ui, sans-serif";
    const dateText = snapshot.snapshotDate;
    const dateW = ctx.measureText(dateText).width;
    const calX = size - 48 - dateW - 28;
    const calY = 1010;
    ctx.strokeStyle = "#bae6fd";
    ctx.lineWidth = 1.8;
    rr(ctx, calX, calY, 18, 17, 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(calX, calY + 5);
    ctx.lineTo(calX + 18, calY + 5);
    ctx.moveTo(calX + 5, calY - 2);
    ctx.lineTo(calX + 5, calY + 2);
    ctx.moveTo(calX + 13, calY - 2);
    ctx.lineTo(calX + 13, calY + 2);
    ctx.stroke();
    ctx.fillText(dateText, size - 48, 1026);
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob((result) => result ? resolve(result) : reject(new Error("PNG export failed")), "image/png");
    });
    const filename = buildSocialImageFilename(snapshot.login, snapshot.isoDate);
    const file = new File([blob], filename, { type: "image/png" });
    const dataUrl = canvas.toDataURL("image/png");
    cachedKey = key;
    cachedResult = { blob, file, filename, dataUrl, width: size, height: size };
    return cachedResult;
  }

  // share-export-browser.ts
  window.renderAquaSocialImage = renderAquaSocialImage;
})();
