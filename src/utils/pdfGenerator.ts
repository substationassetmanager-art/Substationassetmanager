import { jsPDF } from 'jspdf';
import { Feeder, Unit, Substation, Panel, FeederFuse, Relay, StageProtection, FeederProtection } from '../types';

/**
 * Generates and downloads a highly detailed, world-class engineering specification PDF datasheet
 * for a particular substation feeder.
 */
export function generateFeederPDF(
  feeder: Feeder,
  panel: Panel,
  substation: Substation,
  unit: Unit,
  exportedBy: string = 'Substation Asset Manager System'
) {
  // Create PDF document (portrait, A4 size, millimeter units)
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 15;
  const contentWidth = pageWidth - (margin * 2); // 180mm
  const bottomMargin = 18;
  const maxY = pageHeight - bottomMargin;

  let y = 15; // Current Y-coordinate in mm

  // Modern Professional Color Palette
  const colors = {
    primary: { r: 15, g: 23, b: 42 },          // Navy Slate #0F172A
    primaryLight: { r: 30, g: 41, b: 59 },     // Slate #1E293B
    secondary: { r: 71, g: 85, b: 105 },       // Slate-600 #475569
    accentBlue: { r: 37, g: 99, b: 235 },      // Royal Blue #2563EB
    accentCyan: { r: 14, g: 165, b: 233 },     // Sky/Cyan #0EA5E9
    accentAmber: { r: 217, g: 119, b: 6 },     // Warm Amber #D97706
    accentGreen: { r: 16, g: 185, b: 129 },    // Emerald Green #10B981
    accentPurple: { r: 124, g: 58, b: 237 },   // Violet/Purple #7C3AED
    accentRose: { r: 225, g: 29, b: 72 },      // Rose Red #E11D48
    textDark: { r: 15, g: 23, b: 42 },         // Primary Text #0F172A
    textMuted: { r: 100, g: 116, b: 139 },     // Slate-500 #64748B
    bgLight: { r: 248, g: 250, b: 252 },       // Slate-50 #F8FAFC
    bgBox: { r: 241, g: 245, b: 249 },         // Slate-100 #F1F5F9
    borderLight: { r: 226, g: 232, b: 240 },   // Slate-200 #E2E8F0
    borderDark: { r: 203, g: 213, b: 225 },    // Slate-300 #CBD5E1
  };

  // Helper to ensure we don't overflow the page
  const checkPageBreak = (neededHeight: number) => {
    if (y + neededHeight > maxY) {
      doc.addPage();
      y = 20; // Top Y after running header margin
    }
  };

  // Helper to draw clean badge pills
  const drawBadge = (
    text: string,
    x: number,
    yPos: number,
    bgColor = colors.accentBlue,
    textColor = { r: 255, g: 255, b: 255 },
    fontSize = 7.5
  ) => {
    doc.saveGraphicsState();
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(fontSize);
    
    const textWidth = doc.getTextWidth(text);
    const badgeWidth = textWidth + 6;
    const badgeHeight = 5;

    doc.setFillColor(bgColor.r, bgColor.g, bgColor.b);
    doc.roundedRect(x, yPos - 3.8, badgeWidth, badgeHeight, 1.2, 1.2, 'F');

    doc.setTextColor(textColor.r, textColor.g, textColor.b);
    doc.text(text, x + (badgeWidth / 2), yPos, { align: 'center' });
    
    doc.restoreGraphicsState();
    return badgeWidth;
  };

  // Draw Page 1 Main Branding Header & Hero Card
  const drawPageOneHeader = () => {
    doc.saveGraphicsState();

    // Top Dark Header Banner
    doc.setFillColor(colors.primary.r, colors.primary.g, colors.primary.b);
    doc.roundedRect(margin, y, contentWidth, 24, 2, 2, 'F');

    // Royal Blue accent bottom bar in header
    doc.setFillColor(colors.accentBlue.r, colors.accentBlue.g, colors.accentBlue.b);
    doc.rect(margin, y + 22.5, contentWidth, 1.5, 'F');

    // Plant / Org Header Title
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(255, 255, 255);
    doc.text('SUBSTATION ELECTRICAL ASSET SPECIFICATION DATASHEET', margin + 6, y + 8.5);

    // Subtitle
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(191, 219, 254); // Light blue #BFDBFE
    doc.text('AUTOMATED ELECTRICAL REGISTER • PROTECTION COORDINATION & EQUIPMENT MATRIX', margin + 6, y + 15);

    // Right Logo / SAM Badge
    doc.setFillColor(colors.accentBlue.r, colors.accentBlue.g, colors.accentBlue.b);
    doc.roundedRect(margin + contentWidth - 28, y + 4.5, 22, 14, 1.5, 1.5, 'F');
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(0.4);
    doc.roundedRect(margin + contentWidth - 28, y + 4.5, 22, 14, 1.5, 1.5, 'S');

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.text('SAM', margin + contentWidth - 17, y + 12.5, { align: 'center' });

    y += 28;

    // HERO FEEDER CARD SUMMARY
    doc.setFillColor(colors.bgBox.r, colors.bgBox.g, colors.bgBox.b);
    doc.setDrawColor(colors.borderDark.r, colors.borderDark.g, colors.borderDark.b);
    doc.setLineWidth(0.4);
    doc.roundedRect(margin, y, contentWidth, 26, 2, 2, 'FD');

    // Left Accent Bar on Hero Card
    doc.setFillColor(colors.accentBlue.r, colors.accentBlue.g, colors.accentBlue.b);
    doc.roundedRect(margin, y, 3, 26, 1, 1, 'F');

    // Feeder Title in Hero Card
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(colors.primary.r, colors.primary.g, colors.primary.b);
    const feederTitle = `[${feeder.feederNo}] ${feeder.name}`;
    doc.text(feederTitle, margin + 7, y + 8);

    // Badges inside Hero Card
    let badgeX = margin + 7;
    const heroY = y + 16;

    // Type Badge
    badgeX += drawBadge(`TYPE: ${feeder.type}`, badgeX, heroY, colors.primaryLight) + 3;

    // Voltage Badge
    if (feeder.voltageLevel) {
      badgeX += drawBadge(`VOLTAGE: ${feeder.voltageLevel}`, badgeX, heroY, colors.accentBlue) + 3;
    }

    // Capacity / Current Badge
    const capacityText = feeder.flc ? `FLC: ${feeder.flc}` : 
                         feeder.currentRating ? `RATING: ${feeder.currentRating}` :
                         feeder.kwRating ? `CAPACITY: ${feeder.kwRating} kW` :
                         feeder.kvaRating ? `KVA: ${feeder.kvaRating}` : '';
    if (capacityText) {
      badgeX += drawBadge(capacityText, badgeX, heroY, colors.accentAmber) + 3;
    }

    // Location Hierarchy Line at bottom of Hero Box
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(colors.secondary.r, colors.secondary.g, colors.secondary.b);
    const locText = `Unit: ${unit.name}  |  Substation: ${substation.name}  |  Panel: ${panel.name}`;
    doc.text(locText, margin + 7, y + 22.5);

    y += 32;
    doc.restoreGraphicsState();
  };

  // Section Headers
  const drawSectionHeader = (title: string, accentColor = colors.accentBlue) => {
    checkPageBreak(16);
    doc.saveGraphicsState();

    // Vertical Accent Pill
    doc.setFillColor(accentColor.r, accentColor.g, accentColor.b);
    doc.roundedRect(margin, y - 1, 3, 6, 0.8, 0.8, 'F');

    // Section Title Text
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(colors.primary.r, colors.primary.g, colors.primary.b);
    doc.text(title.toUpperCase(), margin + 6, y + 3.5);

    // Title width calculation to extend right divider line
    const titleWidth = doc.getTextWidth(title.toUpperCase());
    const dividerStartX = margin + 8 + titleWidth;

    if (dividerStartX < margin + contentWidth - 10) {
      doc.setDrawColor(colors.borderLight.r, colors.borderLight.g, colors.borderLight.b);
      doc.setLineWidth(0.4);
      doc.line(dividerStartX, y + 2.5, margin + contentWidth, y + 2.5);
    }

    y += 9;
    doc.restoreGraphicsState();
  };

  // Smart 2-Column Grid Renderer for Metadata & Specifications
  const renderInfoGrid = (data: { label: string; value: string; isBold?: boolean }[]) => {
    if (!data || data.length === 0) return;

    doc.saveGraphicsState();

    const colWidth = (contentWidth - 4) / 2; // 88mm per column
    let i = 0;

    while (i < data.length) {
      const item1 = data[i];
      const valStr1 = item1.value || 'N/A';

      // Check if value is long or multi-line -> render full width (spanning both columns)
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8);
      const fullLines = doc.splitTextToSize(valStr1, contentWidth - colWidth / 2 - 8);
      const isFullWidth = valStr1.length > 45 || fullLines.length > 1 || (i === data.length - 1 && data.length % 2 === 1);

      if (isFullWidth) {
        // Full width row
        const valueLines = doc.splitTextToSize(valStr1, contentWidth - 62);
        const rowHeight = Math.max(7, 4 + (valueLines.length * 4));
        checkPageBreak(rowHeight + 2);

        // Row background box
        doc.setFillColor(colors.bgLight.r, colors.bgLight.g, colors.bgLight.b);
        doc.setDrawColor(colors.borderLight.r, colors.borderLight.g, colors.borderLight.b);
        doc.setLineWidth(0.2);
        doc.roundedRect(margin, y, contentWidth, rowHeight, 1, 1, 'FD');

        // Label
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(colors.secondary.r, colors.secondary.g, colors.secondary.b);
        doc.text(item1.label, margin + 3, y + 4.5);

        // Value
        doc.setFont('Helvetica', item1.isBold ? 'bold' : 'normal');
        doc.setFontSize(8);
        doc.setTextColor(colors.textDark.r, colors.textDark.g, colors.textDark.b);
        for (let l = 0; l < valueLines.length; l++) {
          doc.text(valueLines[l], margin + 58, y + 4.5 + (l * 4));
        }

        y += rowHeight + 2.5;
        i++;
      } else {
        // 2-Column side-by-side pair
        const item2 = (i + 1 < data.length) ? data[i + 1] : null;
        const valStr2 = item2 ? (item2.value || 'N/A') : '';

        const lines1 = doc.splitTextToSize(valStr1, colWidth - 36);
        const lines2 = item2 ? doc.splitTextToSize(valStr2, colWidth - 36) : [];

        const maxLines = Math.max(lines1.length, lines2.length, 1);
        const rowHeight = Math.max(7, 4 + (maxLines * 4));

        checkPageBreak(rowHeight + 2);

        // Left Col Box
        const x1 = margin;
        doc.setFillColor(colors.bgLight.r, colors.bgLight.g, colors.bgLight.b);
        doc.setDrawColor(colors.borderLight.r, colors.borderLight.g, colors.borderLight.b);
        doc.setLineWidth(0.2);
        doc.roundedRect(x1, y, colWidth, rowHeight, 1, 1, 'FD');

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(7.8);
        doc.setTextColor(colors.secondary.r, colors.secondary.g, colors.secondary.b);
        
        // Wrap label if needed
        const labelLines1 = doc.splitTextToSize(item1.label, 36);
        for (let l = 0; l < labelLines1.length; l++) {
          doc.text(labelLines1[l], x1 + 2.5, y + 4 + (l * 3.5));
        }

        doc.setFont('Helvetica', item1.isBold ? 'bold' : 'normal');
        doc.setFontSize(8);
        doc.setTextColor(colors.textDark.r, colors.textDark.g, colors.textDark.b);
        for (let l = 0; l < lines1.length; l++) {
          doc.text(lines1[l], x1 + 37, y + 4.2 + (l * 3.8));
        }

        // Right Col Box (if item2 exists)
        if (item2) {
          const x2 = margin + colWidth + 4;
          doc.setFillColor(colors.bgLight.r, colors.bgLight.g, colors.bgLight.b);
          doc.setDrawColor(colors.borderLight.r, colors.borderLight.g, colors.borderLight.b);
          doc.setLineWidth(0.2);
          doc.roundedRect(x2, y, colWidth, rowHeight, 1, 1, 'FD');

          doc.setFont('Helvetica', 'bold');
          doc.setFontSize(7.8);
          doc.setTextColor(colors.secondary.r, colors.secondary.g, colors.secondary.b);
          
          const labelLines2 = doc.splitTextToSize(item2.label, 36);
          for (let l = 0; l < labelLines2.length; l++) {
            doc.text(labelLines2[l], x2 + 2.5, y + 4 + (l * 3.5));
          }

          doc.setFont('Helvetica', item2.isBold ? 'bold' : 'normal');
          doc.setFontSize(8);
          doc.setTextColor(colors.textDark.r, colors.textDark.g, colors.textDark.b);
          for (let l = 0; l < lines2.length; l++) {
            doc.text(lines2[l], x2 + 37, y + 4.2 + (l * 3.8));
          }

          i += 2;
        } else {
          i += 1;
        }

        y += rowHeight + 2.5;
      }
    }

    doc.restoreGraphicsState();
    y += 1.5;
  };

  // Helper inside PDF to render relay protection information: ONLY CT/PT ratios, Active Protection functions, and LED Details
  const renderProtectionFields = (p: FeederProtection, isMotor: boolean, feederType?: string) => {
    // 1. CT & PT Ratios
    const ctPtItems = [
      { label: 'Phase Current CT Ratio:', value: p.phaseCtRatio || p.ctRatio || 'Not Configured' },
      { label: 'Earth Current CT Ratio:', value: p.earthCtRatio || 'Not Configured' },
      { label: 'Main Busbar PT Ratio:', value: p.ptRatio || 'Not Configured' },
      { label: 'CBCT Sensor Installed:', value: p.cbctAvailable ? 'Yes' : 'No / None' },
    ];

    if (p.cbctAvailable) {
      ctPtItems.push(
        { label: 'CBCT Core Balance CT Ratio:', value: p.cbctCtRatio || 'N/A' }
      );
    }

    renderInfoGrid(ctPtItems);

    // 2. Active Protection Functions ONLY
    const activeProtections: { label: string; value: string; isBold?: boolean }[] = [];

    const isStageActive = (stage?: StageProtection) => {
      return !!(stage && (stage.pickupCurrentAmps || stage.curveType || stage.tms || stage.timeDelay));
    };

    if (isStageActive(p.overcurrentStage1)) {
      activeProtections.push({ label: 'Phase Overcurrent (50/51) Stage 1:', value: 'ACTIVE / ENABLED', isBold: true });
    }
    if (isStageActive(p.overcurrentStage2)) {
      activeProtections.push({ label: 'Phase Overcurrent (50/51) Stage 2 (Inst):', value: 'ACTIVE / ENABLED', isBold: true });
    }
    if (isStageActive(p.earthFaultStage1)) {
      activeProtections.push({ label: 'Earth Fault (50N/51N) Stage 1:', value: 'ACTIVE / ENABLED', isBold: true });
    }
    if (isStageActive(p.earthFaultStage2)) {
      activeProtections.push({ label: 'Earth Fault (50N/51N) Stage 2 (Inst):', value: 'ACTIVE / ENABLED', isBold: true });
    }
    if (p.undervoltagePickup || p.undervoltageTimeDelay) {
      activeProtections.push({ label: 'Undervoltage Protection (27):', value: 'ACTIVE / ENABLED', isBold: true });
    }
    if (isMotor) {
      if (p.processTripAvailable === 'Yes' || p.processTripTbDetail || p.intertripTbDetail) {
        let val = 'AVAILABLE / ENABLED';
        const tb = p.processTripTbDetail || p.intertripTbDetail;
        if (tb) val += ` (TB No: ${tb})`;
        activeProtections.push({ label: 'Process Trip Interlock:', value: val, isBold: true });
      } else if (p.processTripAvailable === 'No') {
        activeProtections.push({ label: 'Process Trip Interlock:', value: 'NOT AVAILABLE', isBold: false });
      } else if (p.intertripType) {
        let val = 'AVAILABLE / ENABLED';
        const tb = p.intertripTbDetail || p.processTripTbDetail;
        if (tb) val += ` (TB No: ${tb})`;
        activeProtections.push({ label: 'Process Trip Interlock:', value: val, isBold: true });
      }
    } else if (feederType !== 'Buscoupler') {
      if (p.intertripType || p.intertripRelayName) {
        let val = 'ACTIVE / ENABLED';
        if (p.intertripType) val += ` (${p.intertripType.toUpperCase()} Inter-trip)`;
        activeProtections.push({ label: 'Inter-trip Protection Scheme:', value: val, isBold: true });
      }
    }

    if (isMotor) {
      if (p.thermalPickup || p.thermalTimeDelay || p.thermalTimeConstant) {
        activeProtections.push({ label: 'Thermal Overload Protection (49):', value: 'ACTIVE / ENABLED', isBold: true });
      }
      if (p.negativeSequencePickup || p.negativeSequenceTimeDelay) {
        activeProtections.push({ label: 'Phase Unbalance / Neg Seq (46):', value: 'ACTIVE / ENABLED', isBold: true });
      }
      if (p.stallPickup || p.stallTimeDelay) {
        activeProtections.push({ label: 'Motor Stall Protection (51LR):', value: 'ACTIVE / ENABLED', isBold: true });
      }
      if (p.lockedRotorPickup || p.lockedRotorTimeDelay) {
        activeProtections.push({ label: 'Locked Rotor Protection (48):', value: 'ACTIVE / ENABLED', isBold: true });
      }
    }

    if (p.stabilizingResistanceAvailable) {
      activeProtections.push({ 
        label: 'Stabilizing Resistance Scheme:', 
        value: `ACTIVE ${p.stabilizingResistanceUsedFor ? `(${p.stabilizingResistanceUsedFor})` : ''}`, 
        isBold: true 
      });
    }

    if (activeProtections.length > 0) {
      checkPageBreak(12);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(colors.secondary.r, colors.secondary.g, colors.secondary.b);
      doc.text('Active Protection Functions:', margin, y);
      y += 4.5;

      renderInfoGrid(activeProtections);
    }

    // 3. LED Details ONLY
    if (p.ledDetails && p.ledDetails.length > 0) {
      checkPageBreak(12);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(colors.secondary.r, colors.secondary.g, colors.secondary.b);
      doc.text('Hardware HMI Latch Programmable LED Indicators:', margin, y);
      y += 4.5;

      const ledItems = p.ledDetails.map(led => ({
        label: `LED No. ${led.ledNo || 'N/A'}: ${led.label || 'Unassigned'}`,
        value: `Indicator Color: ${led.color || 'Red'} | Reset Sequence: ${led.resetType || 'Manual Reset'}`
      }));
      renderInfoGrid(ledItems);
    }
  };

  // ==========================================
  // START BUILDING DOCUMENT CONTENT
  // ==========================================

  // Page 1 Header Banner & Hero Card
  drawPageOneHeader();

  // SECTION 1: ASSET HIERARCHICAL ORIGIN & METADATA
  drawSectionHeader('1. Asset Hierarchical Location & Metadata', colors.accentBlue);

  const metadataItems = [
    { label: 'Feeder Designation:', value: `[${feeder.feederNo}] ${feeder.name}`, isBold: true },
    { label: 'Asset Unique Tag ID:', value: feeder.id },
    { label: 'System Voltage Class:', value: feeder.voltageLevel, isBold: true },
    { label: 'Feeder Functional Type:', value: feeder.type, isBold: true },
    { label: 'Installed Unit:', value: unit.name },
    { label: 'Substation Sub-Block:', value: substation.name },
    { label: 'Cubicle Switchgear Panel:', value: panel.name },
  ];

  if (panel.controlSupplyType) {
    metadataItems.push({ label: 'Panel Control Supply:', value: panel.controlSupplyType });
  }
  if (panel.dualSourceProvided !== undefined) {
    metadataItems.push({ label: 'Dual Source Provided:', value: panel.dualSourceProvided ? 'Yes' : 'No' });
  }
  if (panel.controlSupplyType === 'DC' && panel.diodeORingProvided !== undefined) {
    metadataItems.push({ label: 'Diode O-Ring (if DC):', value: panel.diodeORingProvided ? 'Yes' : 'No' });
  }
  if (panel.changeoverAvailable !== undefined) {
    metadataItems.push({ label: 'Changeover in Supply:', value: panel.changeoverAvailable ? 'Available' : 'Not Available' });
  }

  metadataItems.push({ label: 'Last Registry Sync:', value: new Date(feeder.updatedAt).toLocaleString() });

  renderInfoGrid(metadataItems);

  // SECTION 2: ELECTRICAL RATING SPECIFICATIONS
  const ratingDetails: { label: string; value: string; isBold?: boolean }[] = [];

  if (feeder.type === 'UPS') {
    if (feeder.kvaRating) ratingDetails.push({ label: 'UPS KVA Capacity Rating:', value: feeder.kvaRating, isBold: true });
    if (feeder.manufacturerDetail) ratingDetails.push({ label: 'Manufacturer Detail:', value: feeder.manufacturerDetail });
    if (feeder.installedYear) ratingDetails.push({ label: 'Installed Year:', value: feeder.installedYear });
    if (feeder.outputType) ratingDetails.push({ label: 'Output Type Configuration:', value: feeder.outputType });
    if (feeder.batteryBankType) ratingDetails.push({ label: 'Battery Bank Configuration:', value: feeder.batteryBankType });
    if (feeder.bypassSupplyType) ratingDetails.push({ label: 'Bypass Supply Configuration:', value: feeder.bypassSupplyType });
    if (feeder.ups1Source) ratingDetails.push({ label: 'UPS-1 Source:', value: feeder.ups1Source });
    if (feeder.ups2Source) ratingDetails.push({ label: 'UPS-2 Source:', value: feeder.ups2Source });

    if (feeder.bypassSupplyType === 'Single Bypass supply' && feeder.bypassSupplySource) {
      ratingDetails.push({ label: 'Bypass Supply Source:', value: feeder.bypassSupplySource });
    } else if (feeder.bypassSupplyType === 'Dual Bypass supply') {
      if (feeder.bypassSupplyUps1Source) ratingDetails.push({ label: 'Bypass UPS-1 Source:', value: feeder.bypassSupplyUps1Source });
      if (feeder.bypassSupplyUps2Source) ratingDetails.push({ label: 'Bypass UPS-2 Source:', value: feeder.bypassSupplyUps2Source });
    }

    if (feeder.batteryBankType === 'Single battery bank') {
      if (feeder.batteryBank1CellCount) ratingDetails.push({ label: 'Battery Cells Count:', value: feeder.batteryBank1CellCount });
      if (feeder.batteryBank1AhRating) ratingDetails.push({ label: 'Battery AH Rating:', value: feeder.batteryBank1AhRating });
    } else if (feeder.batteryBankType === 'Dual battery bank' || feeder.batteryBankType === 'Double battery bank') {
      if (feeder.batteryBank1CellCount) ratingDetails.push({ label: 'Battery 1 Cells Count:', value: feeder.batteryBank1CellCount });
      if (feeder.batteryBank1AhRating) ratingDetails.push({ label: 'Battery 1 AH Rating:', value: feeder.batteryBank1AhRating });
      if (feeder.batteryBank2CellCount) ratingDetails.push({ label: 'Battery 2 Cells Count:', value: feeder.batteryBank2CellCount });
      if (feeder.batteryBank2AhRating) ratingDetails.push({ label: 'Battery 2 AH Rating:', value: feeder.batteryBank2AhRating });
    }

    if (feeder.lastCapacitorReplacementDate) ratingDetails.push({ label: 'Last Capacitor Replacement:', value: feeder.lastCapacitorReplacementDate });
    if (feeder.lastFanReplacementDate) ratingDetails.push({ label: 'Last Fan Replacement:', value: feeder.lastFanReplacementDate });
  } else if (feeder.type === 'Battery charger') {
    if (feeder.currentRating) ratingDetails.push({ label: 'Battery Charger Current Rating:', value: feeder.currentRating, isBold: true });
    if (feeder.manufacturerDetail) ratingDetails.push({ label: 'Manufacturer Detail:', value: feeder.manufacturerDetail });
    if (feeder.installedYear) ratingDetails.push({ label: 'Installed Year:', value: feeder.installedYear });
    if (feeder.outputType) ratingDetails.push({ label: 'Output Type Configuration:', value: feeder.outputType });
    if (feeder.chargerSourceType) ratingDetails.push({ label: 'Source Configuration:', value: feeder.chargerSourceType });

    if (feeder.chargerSourceType === 'Single Source') {
      if (feeder.charger1Source) ratingDetails.push({ label: 'Charger-1 Source:', value: feeder.charger1Source });
      if (feeder.charger2Source) ratingDetails.push({ label: 'Charger-2 Source:', value: feeder.charger2Source });
    } else if (feeder.chargerSourceType === 'Double Source') {
      if (feeder.charger1Source1) ratingDetails.push({ label: 'Charger-1 Source-1:', value: feeder.charger1Source1 });
      if (feeder.charger1Source2) ratingDetails.push({ label: 'Charger-1 Source-2:', value: feeder.charger1Source2 });
      if (feeder.charger2Source1) ratingDetails.push({ label: 'Charger-2 Source-1:', value: feeder.charger2Source1 });
      if (feeder.charger2Source2) ratingDetails.push({ label: 'Charger-2 Source-2:', value: feeder.charger2Source2 });
    }

    if (feeder.batteryBankType) {
      ratingDetails.push({ label: 'Battery Bank Type:', value: feeder.batteryBankType });
      if (feeder.batteryBankType === 'Single battery bank') {
        if (feeder.batteryBank1CellCount) ratingDetails.push({ label: 'Battery Cells Count:', value: feeder.batteryBank1CellCount });
        if (feeder.batteryBank1AhRating) ratingDetails.push({ label: 'Battery AH Rating:', value: feeder.batteryBank1AhRating });
      } else {
        if (feeder.batteryBank1CellCount) ratingDetails.push({ label: 'Battery 1 Cells Count:', value: feeder.batteryBank1CellCount });
        if (feeder.batteryBank1AhRating) ratingDetails.push({ label: 'Battery 1 AH Rating:', value: feeder.batteryBank1AhRating });
        if (feeder.batteryBank2CellCount) ratingDetails.push({ label: 'Battery 2 Cells Count:', value: feeder.batteryBank2CellCount });
        if (feeder.batteryBank2AhRating) ratingDetails.push({ label: 'Battery 2 AH Rating:', value: feeder.batteryBank2AhRating });
      }
    }
  } else if (feeder.type === 'MCC SFU Incomer' || feeder.type === 'MCC Motor feeder' || feeder.type === 'MCC Outgoing feeder') {
    if (feeder.sfuRating) ratingDetails.push({ label: 'SFU Rating:', value: feeder.sfuRating });
    if (feeder.fuseRating) ratingDetails.push({ label: 'Fuse Rating:', value: feeder.fuseRating });
    if (feeder.controlSupplySource) ratingDetails.push({ label: 'Control Supply Source:', value: feeder.controlSupplySource });
    if (feeder.elrAvailable) ratingDetails.push({ label: 'ELR Available:', value: feeder.elrAvailable });

    if (feeder.olrAvailable) {
      ratingDetails.push({ label: 'OLR Available:', value: feeder.olrAvailable });
      if (feeder.olrAvailable === 'Yes') {
        if (feeder.olrManufacturer) ratingDetails.push({ label: 'OLR Manufacturer:', value: feeder.olrManufacturer });
        if (feeder.olrSetting) ratingDetails.push({ label: 'OLR Setting:', value: feeder.olrSetting });
      }
    }
  } else if (feeder.type === 'Generator') {
    if (feeder.generatorMwRating) ratingDetails.push({ label: 'Generator MW Capacity Rating:', value: `${feeder.generatorMwRating} MW`, isBold: true });
    if (feeder.generatorVoltageRating) ratingDetails.push({ label: 'Generator Voltage Rating:', value: `${feeder.generatorVoltageRating} kV` });
    if (feeder.generatorRpm) ratingDetails.push({ label: 'Generator RPM Speed:', value: `${feeder.generatorRpm} RPM` });
    if (feeder.generatorMake) ratingDetails.push({ label: 'Generator Make / Manufacturer:', value: feeder.generatorMake });
    if (feeder.flc) ratingDetails.push({ label: 'Full Load Current (FLC):', value: feeder.flc });
    if (feeder.currentRating) ratingDetails.push({ label: 'Current Rating:', value: feeder.currentRating });
  } else if (feeder.type === 'Excitation Panel') {
    if (feeder.excitationManufacturer) ratingDetails.push({ label: 'Excitation System Manufacturer:', value: feeder.excitationManufacturer, isBold: true });
    if (feeder.excitationInputPhase) ratingDetails.push({ label: 'Input Power Supply Phase:', value: feeder.excitationInputPhase });
    if (feeder.excitationInputSource) ratingDetails.push({ label: 'Input Power Source Type:', value: feeder.excitationInputSource });
    if (feeder.excitationMccChangeover) ratingDetails.push({ label: 'MCC Supply Changeover Scheme:', value: feeder.excitationMccChangeover });
    if (feeder.excitationMccSource1) ratingDetails.push({ label: 'MCC Supply Source 1 Detail:', value: feeder.excitationMccSource1 });
    if (feeder.excitationMccSource2) ratingDetails.push({ label: 'MCC Supply Source 2 Detail:', value: feeder.excitationMccSource2 });
    if (feeder.excitationUpsDetail) ratingDetails.push({ label: 'UPS Supply Feeder Detail:', value: feeder.excitationUpsDetail });
    if (feeder.excitationAcdbFeederDetail) ratingDetails.push({ label: 'ACDB Supply Feeder Detail:', value: feeder.excitationAcdbFeederDetail });
    if (feeder.excitationDiodeFailureRelay) ratingDetails.push({ label: 'Diode Failure Relay Scheme:', value: feeder.excitationDiodeFailureRelay });
  } else if (feeder.type === 'Heater Panel') {
    if (feeder.heaterManufacturer) ratingDetails.push({ label: 'Heater Manufacturer:', value: feeder.heaterManufacturer, isBold: true });
    if (feeder.heaterKwRating) ratingDetails.push({ label: 'Heater Capacity Rating:', value: `${feeder.heaterKwRating} kW` });
    if (feeder.flc) ratingDetails.push({ label: 'Full Load Current (FLC):', value: feeder.flc });
  } else if (feeder.type === 'VFD Panel') {
    if (feeder.vfdMake) ratingDetails.push({ label: 'VFD Manufacturer / Make:', value: feeder.vfdMake, isBold: true });
    if (feeder.vfdBypassAvailable) ratingDetails.push({ label: 'VFD Bypass Provision:', value: feeder.vfdBypassAvailable });
    if (feeder.vfdBypassType) ratingDetails.push({ label: 'VFD Bypass Mechanism:', value: feeder.vfdBypassType });
    if (feeder.kwRating) ratingDetails.push({ label: 'Motor kW Capacity:', value: `${feeder.kwRating} kW` });
    if (feeder.flc) ratingDetails.push({ label: 'Full Load Current (FLC):', value: feeder.flc });
  } else if (feeder.type === 'ACDB' || feeder.type === 'DCDB') {
    if (feeder.sfuMccbMcbRating) ratingDetails.push({ label: 'Main Incomer SFU/MCCB Rating:', value: feeder.sfuMccbMcbRating, isBold: true });
    if (feeder.fuseRating) ratingDetails.push({ label: 'Main Incomer Fuse Rating:', value: feeder.fuseRating });
    if (feeder.feedingUps) ratingDetails.push({ label: 'Feeding UPS Unit:', value: feeder.feedingUps });
    if (feeder.feedingBatteryCharger) ratingDetails.push({ label: 'Feeding Battery Charger Unit:', value: feeder.feedingBatteryCharger });
  } else {
    // Incomer (e.g. STG-1 I/C-1), Buscoupler, Outgoing Feeder, Motor Feeder, Bus PT, Line PT, etc.
    if (feeder.flc) ratingDetails.push({ label: 'Full Load Current (FLC):', value: feeder.flc });
    if (feeder.currentRating) ratingDetails.push({ label: 'Feeder Max Continuous Rating:', value: feeder.currentRating });
    
    if (feeder.type === 'Motor Feeder' && feeder.kwRating) {
      ratingDetails.push({ label: 'Motor kW Capacity Rating:', value: `${feeder.kwRating} kW` });
    } else if ((feeder.type === 'Bus PT' || feeder.type === 'Line PT')) {
      if (feeder.ptMcbRating) ratingDetails.push({ label: 'PT MCB Rating:', value: feeder.ptMcbRating });
      if (feeder.ptPrimaryType) ratingDetails.push({ label: 'Primary Side Protection:', value: `${feeder.ptPrimaryType}${feeder.ptPrimaryMcbRating ? ` (${feeder.ptPrimaryMcbRating})` : ''}` });
      if (feeder.ptSecondaryType) ratingDetails.push({ label: 'Secondary Side Protection:', value: `${feeder.ptSecondaryType}${feeder.ptSecondaryMcbRating ? ` (${feeder.ptSecondaryMcbRating})` : ''}` });
      if (feeder.ptMcbBlockingAvailable) ratingDetails.push({ label: 'PT MCB Trip Blocking Available:', value: feeder.ptMcbBlockingAvailable });
      if (feeder.ptFuseFailureRelayAvailable) ratingDetails.push({ label: 'Fuse Failure Relay Scheme:', value: feeder.ptFuseFailureRelayAvailable });
    }

    if (feeder.linePtAvailable === 'Yes') {
      ratingDetails.push({ label: 'Line PT Available in Feeder:', value: 'Yes' });
      if (feeder.ptPrimaryType) ratingDetails.push({ label: 'Line PT Primary Protection:', value: `${feeder.ptPrimaryType}${feeder.ptPrimaryMcbRating ? ` (${feeder.ptPrimaryMcbRating})` : ''}` });
      if (feeder.ptSecondaryType) ratingDetails.push({ label: 'Line PT Secondary Protection:', value: `${feeder.ptSecondaryType}${feeder.ptSecondaryMcbRating ? ` (${feeder.ptSecondaryMcbRating})` : ''}` });
      if (feeder.ptMcbBlockingAvailable) ratingDetails.push({ label: 'Line PT MCB Trip Blocking:', value: feeder.ptMcbBlockingAvailable });
      if (feeder.ptFuseFailureRelayAvailable) ratingDetails.push({ label: 'Line PT Fuse Failure Relay:', value: feeder.ptFuseFailureRelayAvailable });
      if (feeder.ptMcbRating) ratingDetails.push({ label: 'Line PT Overall MCB Rating:', value: feeder.ptMcbRating });
    }

    if (feeder.remoteStart && feeder.type !== 'Bus PT' && feeder.type !== 'Line PT') ratingDetails.push({ label: 'Local Control Close / Start Command:', value: feeder.remoteStart });
    if (feeder.remoteStop && feeder.type !== 'Bus PT' && feeder.type !== 'Line PT') ratingDetails.push({ label: 'Local Control Trip / Stop Command:', value: feeder.remoteStop });
  }

  if (ratingDetails.length > 0) {
    drawSectionHeader('2. Electrical Load Ratings & Specifications', colors.accentAmber);
    renderInfoGrid(ratingDetails);
  }

  // SECTION 3: CONTROL ROUTING TERMINAL BLOCKS (TB)
  if (feeder.type === 'MCC Motor feeder') {
    const mccTbs: { label: string; value: string }[] = [];
    if (feeder.lcsStartTb) mccTbs.push({ label: 'LCS Start TB No.:', value: feeder.lcsStartTb });
    if (feeder.lcsStopTb) mccTbs.push({ label: 'LCS Stop TB No.:', value: feeder.lcsStopTb });
    if (feeder.dcsStartTb) mccTbs.push({ label: 'DCS Start TB No.:', value: feeder.dcsStartTb });
    if (feeder.dcsStopTb) mccTbs.push({ label: 'DCS Stop TB No.:', value: feeder.dcsStopTb });
    if (feeder.runFeedbackAvailable) mccTbs.push({ label: 'Run Feedback Available:', value: feeder.runFeedbackAvailable });
    if (feeder.runFeedbackAvailable === 'Yes' && feeder.runFeedbackTb) mccTbs.push({ label: 'Run Feedback TB No.:', value: feeder.runFeedbackTb });

    if (mccTbs.length > 0) {
      drawSectionHeader('3. Control Command Terminal Block (TB) Mapping', colors.accentGreen);
      renderInfoGrid(mccTbs);
    }
  } else if (feeder.type !== 'UPS' && feeder.type !== 'Battery charger' && feeder.type !== 'MCC SFU Incomer' && feeder.type !== 'MCC Outgoing feeder' && feeder.type !== 'Generator' && feeder.type !== 'Bus PT' && feeder.type !== 'Line PT') {
    const lcsStart = feeder.lcsStartTb || (feeder.lcsStartStopTb ? (feeder.lcsStartStopTb.includes(' / ') ? feeder.lcsStartStopTb.split(' / ')[0] : feeder.lcsStartStopTb) : '');
    const lcsStop = feeder.lcsStopTb || (feeder.lcsStartStopTb && feeder.lcsStartStopTb.includes(' / ') ? feeder.lcsStartStopTb.split(' / ')[1] : '');
    const dcsStart = feeder.dcsStartTb || (feeder.dcsStartStopTb ? (feeder.dcsStartStopTb.includes(' / ') ? feeder.dcsStartStopTb.split(' / ')[0] : feeder.dcsStartStopTb) : '');
    const dcsStop = feeder.dcsStopTb || (feeder.dcsStartStopTb && feeder.dcsStartStopTb.includes(' / ') ? feeder.dcsStartStopTb.split(' / ')[1] : '');

    const controlItems: { label: string; value: string }[] = [];

    if (feeder.remoteCloseStopTb) {
      controlItems.push({ label: 'Remote Close / Trip TB Allocations:', value: feeder.remoteCloseStopTb });
    }

    if (lcsStart) controlItems.push({ label: 'LCS Start TB No.:', value: lcsStart });
    if (lcsStop) controlItems.push({ label: 'LCS Stop TB No.:', value: lcsStop });
    if (dcsStart) controlItems.push({ label: 'DCS Start TB No.:', value: dcsStart });
    if (dcsStop) controlItems.push({ label: 'DCS Stop TB No.:', value: dcsStop });

    if (feeder.runFeedbackDcsTb) controlItems.push({ label: 'Run Feedback to DCS TB No.:', value: feeder.runFeedbackDcsTb });
    if (feeder.tripFeedbackDcsTb) controlItems.push({ label: 'Trip Feedback to DCS TB No.:', value: feeder.tripFeedbackDcsTb });
    if (feeder.fieldAmmeterTb) controlItems.push({ label: 'Field Ammeter TB No.:', value: feeder.fieldAmmeterTb });

    if (feeder.type === 'Heater Panel') {
      if (feeder.heaterInstrumentTb) controlItems.push({ label: 'Heater Instrument TB No.:', value: feeder.heaterInstrumentTb });
      if (feeder.heaterDcsStartTb) controlItems.push({ label: 'Heater DCS Start TB No.:', value: feeder.heaterDcsStartTb });
      if (feeder.heaterDcsStopTb) controlItems.push({ label: 'Heater DCS Stop TB No.:', value: feeder.heaterDcsStopTb });
      if (feeder.heaterRunFeedbackTb) controlItems.push({ label: 'Heater Run Feedback TB No.:', value: feeder.heaterRunFeedbackTb });
    }

    if (feeder.type === 'Excitation Panel') {
      if (feeder.excitationInputTb) controlItems.push({ label: 'Excitation Input Power TB No.:', value: feeder.excitationInputTb });
      if (feeder.excitationOutputTb) controlItems.push({ label: 'Excitation Output Field TB No.:', value: feeder.excitationOutputTb });
    }

    if (feeder.type === 'VFD Panel') {
      if (feeder.vfdInstrumentReferenceTb) controlItems.push({ label: 'VFD Speed Reference TB No.:', value: feeder.vfdInstrumentReferenceTb });
    }

    if (controlItems.length > 0) {
      drawSectionHeader('3. Control Command Terminal Block (TB) Mapping', colors.accentGreen);
      renderInfoGrid(controlItems);
    }
  }

  // SECTION 4: SOURCE & POWER FEED CONFIGURATION / AUXILIARY FUSES / OUTGOING FEEDERS
  if (feeder.type === 'UPS' || feeder.type === 'Battery charger') {
    drawSectionHeader('4. Source & Power Feed Configuration', colors.primary);

    const sourceDetails: { label: string; value: string }[] = [];

    if (feeder.type === 'UPS') {
      sourceDetails.push(
        { label: 'UPS-1 Source:', value: feeder.ups1Source || 'Not Configured' },
        { label: 'UPS-2 Source:', value: feeder.ups2Source || 'Not Configured' },
        { label: 'Battery Bank Configuration:', value: feeder.batteryBankType || 'Not Configured' },
        { label: 'Bypass Supply Configuration:', value: feeder.bypassSupplyType || 'Not Configured' }
      );

      if (feeder.bypassSupplyType === 'Single Bypass supply') {
        sourceDetails.push({ label: 'Bypass Supply Source:', value: feeder.bypassSupplySource || 'Not Configured' });
      } else if (feeder.bypassSupplyType === 'Dual Bypass supply') {
        sourceDetails.push(
          { label: 'Bypass Supply UPS-1 Source:', value: feeder.bypassSupplyUps1Source || 'Not Configured' },
          { label: 'Bypass Supply UPS-2 Source:', value: feeder.bypassSupplyUps2Source || 'Not Configured' }
        );
      }

      if (feeder.batteryBankType === 'Single battery bank') {
        sourceDetails.push(
          { label: 'Battery Cells (Bank 1):', value: feeder.batteryBank1CellCount || 'Not Configured' },
          { label: 'Battery AH Rating (Bank 1):', value: feeder.batteryBank1AhRating || 'Not Configured' }
        );
      } else if (feeder.batteryBankType === 'Dual battery bank') {
        sourceDetails.push(
          { label: 'Battery Cells (Bank 1):', value: feeder.batteryBank1CellCount || 'Not Configured' },
          { label: 'Battery AH Rating (Bank 1):', value: feeder.batteryBank1AhRating || 'Not Configured' },
          { label: 'Battery Cells (Bank 2):', value: feeder.batteryBank2CellCount || 'Not Configured' },
          { label: 'Battery AH Rating (Bank 2):', value: feeder.batteryBank2AhRating || 'Not Configured' }
        );
      }

      sourceDetails.push(
        { label: 'Capacitor Replacement:', value: feeder.lastCapacitorReplacementDate || 'Not Configured' },
        { label: 'Fan Replacement:', value: feeder.lastFanReplacementDate || 'Not Configured' }
      );
    } else {
      // Battery charger
      sourceDetails.push(
        { label: 'Output Configuration:', value: feeder.outputType || 'Not Configured' },
        { label: 'Source Configuration:', value: feeder.chargerSourceType || 'Not Configured' }
      );

      if (feeder.chargerSourceType === 'Single Source') {
        sourceDetails.push(
          { label: 'Charger-1 Source:', value: feeder.charger1Source || 'Not Configured' },
          { label: 'Charger-2 Source:', value: feeder.charger2Source || 'Not Configured' }
        );
      } else if (feeder.chargerSourceType === 'Double Source') {
        sourceDetails.push(
          { label: 'Charger-1 Source-1:', value: feeder.charger1Source1 || 'Not Configured' },
          { label: 'Charger-1 Source-2:', value: feeder.charger1Source2 || 'Not Configured' },
          { label: 'Charger-2 Source-1:', value: feeder.charger2Source1 || 'Not Configured' },
          { label: 'Charger-2 Source-2:', value: feeder.charger2Source2 || 'Not Configured' }
        );
      }

      sourceDetails.push({ label: 'Battery Bank Type:', value: feeder.batteryBankType || 'Not Configured' });

      if (feeder.batteryBankType === 'Single battery bank') {
        sourceDetails.push(
          { label: 'Battery bank cell no.:', value: feeder.batteryBank1CellCount || 'Not Configured' },
          { label: 'Battery bank Ah. rating:', value: feeder.batteryBank1AhRating || 'Not Configured' }
        );
      } else if (feeder.batteryBankType === 'Double battery bank') {
        sourceDetails.push(
          { label: 'Battery bank 1 cell no.:', value: feeder.batteryBank1CellCount || 'Not Configured' },
          { label: 'Battery bank 1 Ah. rating:', value: feeder.batteryBank1AhRating || 'Not Configured' },
          { label: 'Battery bank 2 cell no.:', value: feeder.batteryBank2CellCount || 'Not Configured' },
          { label: 'Battery bank 2 Ah. rating:', value: feeder.batteryBank2AhRating || 'Not Configured' }
        );
      }
    }

    renderInfoGrid(sourceDetails);
  } else {
    const hasFuses = feeder.fuses && feeder.fuses.length > 0 && 
                     feeder.type !== 'MCC SFU Incomer' && 
                     feeder.type !== 'MCC Motor feeder' && 
                     feeder.type !== 'MCC Outgoing feeder';
    if (hasFuses) {
      const isDistributionBoard = feeder.type === 'ACDB' || feeder.type === 'DCDB';
      const sectionTitle = isDistributionBoard 
        ? `4. Outgoing Load Feeders & Circuits List (${feeder.type})`
        : '4. Auxiliary Control & Sensing Protection Fuses';
      
      drawSectionHeader(sectionTitle, colors.primary);
      checkPageBreak(25);

      doc.saveGraphicsState();
      
      // Draw table header
      doc.setFillColor(colors.primary.r, colors.primary.g, colors.primary.b);
      doc.roundedRect(margin, y, contentWidth, 7, 1, 1, 'F');
      
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      
      if (isDistributionBoard) {
        doc.text('FEEDER DESIGNATION / PURPOSE', margin + 4, y + 4.5);
        doc.text('SFU / MCCB', margin + 75, y + 4.5);
        doc.text('FUSE', margin + 110, y + 4.5);
        doc.text('CONNECTED LOAD / USE', margin + 135, y + 4.5);
      } else {
        doc.text('FUSE DESIGNATION / PATH', margin + 4, y + 4.5);
        doc.text('RATING', margin + 85, y + 4.5);
        doc.text('USE / ASSIGNED PROTECTION PURPOSE', margin + 115, y + 4.5);
      }

      y += 7.5;

      feeder.fuses?.forEach((fuse, index) => {
        const neededHeight = isDistributionBoard ? 12 : 10;
        checkPageBreak(neededHeight);

        // Light background for zebra listing
        if (index % 2 === 1) {
          doc.setFillColor(colors.bgLight.r, colors.bgLight.g, colors.bgLight.b);
          doc.rect(margin, y - 0.5, contentWidth, neededHeight - 1, 'F');
        }

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(colors.textDark.r, colors.textDark.g, colors.textDark.b);
        
        if (isDistributionBoard) {
          // Feeder Name
          doc.text(fuse.detail, margin + 4, y + 5);

          // SFU/MCCB
          doc.setFont('Helvetica', 'normal');
          doc.text(fuse.sfuMccbMcbRating || 'N/A', margin + 75, y + 5);

          // Fuse
          doc.setFont('Helvetica', 'bold');
          doc.text(fuse.rating || 'N/A', margin + 110, y + 5);

          // Connected Load Use
          const wrappedUse = doc.splitTextToSize(fuse.useOfFuse || 'Auxiliary load circuit', 41);
          for (let w = 0; w < wrappedUse.length; w++) {
            doc.text(wrappedUse[w], margin + 135, y + 5 + (w * 3.5));
          }
        } else {
          doc.text(fuse.detail, margin + 4, y + 5);

          // Draw Rating Badge
          drawBadge(fuse.rating || 'N/A', margin + 85, y + 5, colors.accentAmber);

          // Use/Purpose Wrap text
          doc.setFont('Helvetica', 'normal');
          doc.setFontSize(8);
          doc.setTextColor(colors.textDark.r, colors.textDark.g, colors.textDark.b);
          const wrappedUse = doc.splitTextToSize(fuse.useOfFuse || 'General Control / Secondary Loop', 62);
          
          for (let w = 0; w < wrappedUse.length; w++) {
            doc.text(wrappedUse[w], margin + 115, y + 4.5 + (w * 3.5));
          }
        }

        // Border Bottom divider
        doc.setDrawColor(colors.borderLight.r, colors.borderLight.g, colors.borderLight.b);
        doc.setLineWidth(0.2);
        doc.line(margin, y + neededHeight - 0.5, margin + contentWidth, y + neededHeight - 0.5);

        y += neededHeight;
      });

      doc.restoreGraphicsState();
      y += 4;
    }
  }

  // MARSHALLING BOX DETAILS SECTION (For Outgoing Transformer Feeder or Incomer)
  if ((feeder.type === 'Outgoing Transformer Feeder' || feeder.type === 'Incomer') && feeder.marshallingBoxAvailable === 'Yes' && feeder.marshallingBoxDetails && feeder.marshallingBoxDetails.length > 0) {
    drawSectionHeader('Marshalling Box Details & Terminal Block Mapping', colors.primary);
    checkPageBreak(25);

    doc.saveGraphicsState();

    // Draw table header
    doc.setFillColor(colors.primary.r, colors.primary.g, colors.primary.b);
    doc.roundedRect(margin, y, contentWidth, 7, 1, 1, 'F');

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);

    doc.text('S.NO.', margin + 4, y + 4.5);
    doc.text('PROTECTION / CT DETAIL', margin + 25, y + 4.5);
    doc.text('TB NO. (TERMINAL BLOCK)', margin + 125, y + 4.5);

    y += 7.5;

    feeder.marshallingBoxDetails.forEach((mb, index) => {
      const neededHeight = 10;
      checkPageBreak(neededHeight);

      if (index % 2 === 1) {
        doc.setFillColor(colors.bgLight.r, colors.bgLight.g, colors.bgLight.b);
        doc.rect(margin, y - 0.5, contentWidth, neededHeight - 1, 'F');
      }

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(colors.accentBlue.r, colors.accentBlue.g, colors.accentBlue.b);
      doc.text(`${index + 1}`, margin + 6, y + 5);

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(colors.textDark.r, colors.textDark.g, colors.textDark.b);
      doc.text(mb.protectionCtDetail, margin + 25, y + 5);

      // Draw TB No Badge
      drawBadge(mb.tbNo, margin + 125, y + 5, colors.accentGreen);

      doc.setDrawColor(colors.borderLight.r, colors.borderLight.g, colors.borderLight.b);
      doc.setLineWidth(0.2);
      doc.line(margin, y + neededHeight - 0.5, margin + contentWidth, y + neededHeight - 0.5);

      y += neededHeight;
    });

    doc.restoreGraphicsState();
    y += 4;
  }

  // SECTION 4.5: AUTO CHANGEOVER (ACO) SCHEME VERIFICATION
  const hasAco = feeder.acoChecked === 'Yes' || 
                 Boolean(feeder.acoHealthyIndication) || 
                 !!feeder.acoCheckDate || 
                 !!feeder.lastAcoCheckDate || 
                 (feeder.acoCheckRecords && feeder.acoCheckRecords.length > 0) ||
                 feeder.type === 'Buscoupler';

  if (hasAco) {
    drawSectionHeader('Auto Changeover (ACO) Verification & Interlock Schedule', colors.accentGreen);
    
    checkPageBreak(12);
    const acoSummary: { label: string; value: string; isBold?: boolean }[] = [];
    if (feeder.acoChecked) acoSummary.push({ label: 'ACO Scheme Checked:', value: feeder.acoChecked === 'Yes' ? 'YES (Verified)' : 'NO', isBold: true });
    if (feeder.acoHealthyIndication) acoSummary.push({ label: 'ACO Healthy Indication:', value: feeder.acoHealthyIndication });
    if (feeder.acoCheckDate || feeder.lastAcoCheckDate) acoSummary.push({ label: 'Date of Checking:', value: feeder.acoCheckDate || feeder.lastAcoCheckDate || 'Not Specified', isBold: true });
    if (feeder.busCouplerSwitchAvailable) acoSummary.push({ label: 'Buscoupler Control Switch:', value: feeder.busCouplerSwitchAvailable });

    if (acoSummary.length > 0) {
      renderInfoGrid(acoSummary);
    }

    if (feeder.acoCheckItems && feeder.acoCheckItems.length > 0) {
      const checkItems = feeder.acoCheckItems;

      // Table header
      checkPageBreak(12);
      doc.saveGraphicsState();
      doc.setFillColor(colors.primary.r, colors.primary.g, colors.primary.b);
      doc.roundedRect(margin, y, contentWidth, 7, 1, 1, 'F');
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text('S.N.', margin + 3, y + 4.8);
      doc.text('ACO Verification Parameter / Test Question', margin + 15, y + 4.8);
      doc.text('Checked?', margin + 130, y + 4.8, { align: 'center' });
      doc.text('Found Okay?', margin + 160, y + 4.8, { align: 'center' });
      y += 7.5;

      checkItems.forEach((item, idx) => {
        checkPageBreak(8);
        const rowHeight = 7;
        if (idx % 2 === 1) {
          doc.setFillColor(colors.bgLight.r, colors.bgLight.g, colors.bgLight.b);
          doc.rect(margin, y, contentWidth, rowHeight, 'F');
        }

        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(colors.textDark.r, colors.textDark.g, colors.textDark.b);
        
        doc.text(`${idx + 1}`, margin + 3, y + 4.5);
        doc.text(item.description, margin + 15, y + 4.5);

        // Checked status
        if (item.checked) {
          drawBadge('CHECKED', margin + 118, y + 4.8, colors.accentGreen);
        } else {
          drawBadge('NO', margin + 122, y + 4.8, colors.textMuted);
        }

        // Found okay status
        if (item.foundOkay) {
          drawBadge('OKAY', margin + 152, y + 4.8, colors.accentGreen);
        } else {
          drawBadge('NOT OKAY', margin + 148, y + 4.8, colors.accentAmber);
        }

        doc.setDrawColor(colors.borderLight.r, colors.borderLight.g, colors.borderLight.b);
        doc.setLineWidth(0.2);
        doc.line(margin, y + rowHeight, margin + contentWidth, y + rowHeight);
        y += rowHeight;
      });

      doc.restoreGraphicsState();
      y += 4;
    }

    if (feeder.acoCheckRecords && feeder.acoCheckRecords.length > 0) {
      checkPageBreak(12);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(colors.secondary.r, colors.secondary.g, colors.secondary.b);
      doc.text(`ACO Verification History Logs (${feeder.acoCheckRecords.length}):`, margin, y);
      y += 4.5;

      const acoRecordItems = feeder.acoCheckRecords.map(r => ({
        label: `${r.checkDate} [Result: ${r.result}]:`,
        value: `${r.testedBy ? `Tested By: ${r.testedBy}` : ''}${r.observations ? ` | ${r.observations}` : ''}`
      }));
      renderInfoGrid(acoRecordItems);
    }
  }

  // SECTION 5: RELAY PROTECTION (ACTIVE PROTECTION, CT/PT RATIOS & LED DETAILS ONLY)
  const isMccFeeder = feeder.type === 'MCC SFU Incomer' || 
                      feeder.type === 'MCC Motor feeder' || 
                      feeder.type === 'MCC Outgoing feeder';

  if (!isMccFeeder) {
    drawSectionHeader('5. Relay Protection Summary (Active Protections, CT/PT Ratios & LED Details)', colors.accentBlue);
    
    // A) Render overall feeder-level protection summary if configured
    if (feeder.protectionSettings) {
      checkPageBreak(12);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(colors.accentBlue.r, colors.accentBlue.g, colors.accentBlue.b);
      doc.text(`Feeder Protection Details:`, margin, y);
      y += 4.5;

      renderProtectionFields(feeder.protectionSettings, feeder.type === 'Motor Feeder', feeder.type);
    }

    // B) Render each discrete hardware Relay unit
    const relaysList = feeder.relays || [];
    if (relaysList.length > 0) {
      relaysList.forEach((relay, rIdx) => {
        checkPageBreak(14);
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(colors.primary.r, colors.primary.g, colors.primary.b);
        doc.text(`[Relay Device #${rIdx + 1}] ${relay.name}`, margin, y);
        y += 5.5;

        const items = [
          { label: 'Relay Instrument Function:', value: relay.name, isBold: true },
          { label: 'Manufacturer & Brand Make Model:', value: `${relay.manufacturer || 'N/A'} - ${relay.model || (relay.makeModel || 'N/A')}` },
        ];

        renderInfoGrid(items);

        // Render relay-specific active protections, CT/PT ratios & LED details if configured
        if (relay.protectionSettings) {
          checkPageBreak(10);
          doc.setFont('Helvetica', 'bold');
          doc.setFontSize(8.5);
          doc.setTextColor(colors.secondary.r, colors.secondary.g, colors.secondary.b);
          doc.text(`   ↳ Active Protections, CT/PT Ratios & LED Details for ${relay.name}:`, margin + 3, y);
          y += 4.5;

          renderProtectionFields(relay.protectionSettings, feeder.type === 'Motor Feeder', feeder.type);
        }
      });
    } else if (!feeder.protectionSettings) {
      checkPageBreak(12);
      doc.setFont('Helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(colors.textMuted.r, colors.textMuted.g, colors.textMuted.b);
      doc.text('No active Protection Relays or CT/PT ratios have been mapped for this feeder.', margin + 3, y);
      y += 5;
    }
  }

  // SECTION 6: TESTING, INSULATION & MAINTENANCE HISTORY
  const hasStandaloneIr = !!(feeder.lastStatorIrValue || feeder.lastExciterIrValue || feeder.lastFieldResistanceValue || feeder.lastStatorIrDate || feeder.lastExciterIrDate || feeder.lastDavrStepTestDate || feeder.lastDavrPmTestingDate || feeder.lastCo2PanelPmTestingDate);
  const hasIrRecords = feeder.irTestRecords && feeder.irTestRecords.length > 0;
  const hasFieldResistance = feeder.fieldResistanceRecords && feeder.fieldResistanceRecords.length > 0;
  const hasDavrRecords = feeder.davrTestRecords && feeder.davrTestRecords.length > 0;
  const hasCo2Records = feeder.co2PanelTestRecords && feeder.co2PanelTestRecords.length > 0;

  if (hasStandaloneIr || hasIrRecords || hasFieldResistance || hasDavrRecords || hasCo2Records) {
    drawSectionHeader('6. Insulation Resistance, Field Resistance & Testing History', colors.accentGreen);

    if (hasStandaloneIr) {
      const standaloneItems: { label: string; value: string; isBold?: boolean }[] = [];
      if (feeder.lastStatorIrValue) standaloneItems.push({ label: 'Last Stator IR Value:', value: `${feeder.lastStatorIrValue}${feeder.lastStatorIrDate ? ` (Date: ${feeder.lastStatorIrDate})` : ''}`, isBold: true });
      if (feeder.lastExciterIrValue) standaloneItems.push({ label: 'Last Exciter IR Value:', value: `${feeder.lastExciterIrValue}${feeder.lastExciterIrDate ? ` (Date: ${feeder.lastExciterIrDate})` : ''}`, isBold: true });
      if (feeder.lastFieldResistanceValue) standaloneItems.push({ label: 'Last Field Resistance:', value: `${feeder.lastFieldResistanceValue}${feeder.lastFieldResistanceDate ? ` (Date: ${feeder.lastFieldResistanceDate})` : ''}`, isBold: true });
      if (feeder.lastDavrStepTestDate) standaloneItems.push({ label: 'Last DAVR Step Test Date:', value: feeder.lastDavrStepTestDate });
      if (feeder.lastDavrPmTestingDate) standaloneItems.push({ label: 'Last DAVR PM Testing Date:', value: feeder.lastDavrPmTestingDate });
      if (feeder.lastCo2PanelPmTestingDate) standaloneItems.push({ label: 'Last CO2 Panel PM Date:', value: feeder.lastCo2PanelPmTestingDate });

      renderInfoGrid(standaloneItems);
    }

    // IR Records Table
    if (hasIrRecords) {
      checkPageBreak(12);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(colors.secondary.r, colors.secondary.g, colors.secondary.b);
      doc.text(`Insulation Resistance (IR) Value Records (${feeder.irTestRecords?.length || 0}):`, margin, y);
      y += 4.5;

      const irItems = feeder.irTestRecords!.map(rec => ({
        label: `${rec.testDate} [${rec.testType}]:`,
        value: `${rec.value}${rec.testedBy ? ` | Tested By: ${rec.testedBy}` : ''}${rec.remarks ? ` | ${rec.remarks}` : ''}`
      }));
      renderInfoGrid(irItems);
    }

    // Field Resistance Records
    if (hasFieldResistance) {
      checkPageBreak(12);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(colors.secondary.r, colors.secondary.g, colors.secondary.b);
      doc.text(`Field Resistance Log Records (${feeder.fieldResistanceRecords?.length || 0}):`, margin, y);
      y += 4.5;

      const frItems = feeder.fieldResistanceRecords!.map(rec => ({
        label: `${rec.testDate} [Field Resistance]:`,
        value: `${rec.value}${rec.temperature ? ` @ ${rec.temperature}` : ''}${rec.testedBy ? ` | Tested By: ${rec.testedBy}` : ''}${rec.remarks ? ` | ${rec.remarks}` : ''}`
      }));
      renderInfoGrid(frItems);
    }

    // DAVR Records
    if (hasDavrRecords) {
      checkPageBreak(12);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(colors.secondary.r, colors.secondary.g, colors.secondary.b);
      doc.text(`DAVR Step Test & PM Records (${feeder.davrTestRecords?.length || 0}):`, margin, y);
      y += 4.5;

      const davrItems = feeder.davrTestRecords!.map(rec => ({
        label: `${rec.testDate} [${rec.testType}]:`,
        value: `Status: ${rec.status || 'N/A'}${rec.testedBy ? ` | Tested By: ${rec.testedBy}` : ''}${rec.remarks ? ` | ${rec.remarks}` : ''}`
      }));
      renderInfoGrid(davrItems);
    }

    // CO2 Records
    if (hasCo2Records) {
      checkPageBreak(12);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(colors.secondary.r, colors.secondary.g, colors.secondary.b);
      doc.text(`CO2 Panel PM Records (${feeder.co2PanelTestRecords?.length || 0}):`, margin, y);
      y += 4.5;

      const co2Items = feeder.co2PanelTestRecords!.map(rec => ({
        label: `${rec.testDate} [CO2 PM]:`,
        value: `Status: ${rec.status || 'N/A'}${rec.pressureCheck ? ` | Pressure: ${rec.pressureCheck}` : ''}${rec.testedBy ? ` | Tested By: ${rec.testedBy}` : ''}${rec.remarks ? ` | ${rec.remarks}` : ''}`
      }));
      renderInfoGrid(co2Items);
    }
  }

  // SECTION 7: PENDING MAINTENANCE & COMPLIANCE JOBS
  const hasPendingJobs = (feeder.pendingJobRecords && feeder.pendingJobRecords.length > 0) || feeder.pendingJob;
  if (hasPendingJobs) {
    checkPageBreak(20);
    drawSectionHeader('7. Scheduled Pending Maintenance & Compliance Jobs', colors.secondary);

    if (feeder.pendingJobRecords && feeder.pendingJobRecords.length > 0) {
      const jobItems = feeder.pendingJobRecords.map(job => ({
        label: `${job.targetDate} [${job.status || 'Pending'}] (${job.priority || 'Medium'} Priority):`,
        value: `${job.jobTitle}${job.description ? ` - ${job.description}` : ''}${job.assignedTo ? ` | Assigned: ${job.assignedTo}` : ''}`,
        isBold: job.status === 'Pending' || job.priority === 'Critical' || job.priority === 'High'
      }));
      renderInfoGrid(jobItems);
    }

    if (feeder.pendingJob) {
      checkPageBreak(12);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(colors.secondary.r, colors.secondary.g, colors.secondary.b);
      doc.text('General / Unscheduled Pending Notes:', margin, y);
      y += 4.5;
      renderInfoGrid([{ label: 'Pending Notes:', value: feeder.pendingJob }]);
    }
  }

  // ==========================================
  // PASS 2: TWO-PASS HEADER & FOOTER OVERLAY
  // ==========================================
  const totalPages = doc.getNumberOfPages();
  const timestampStr = new Date().toLocaleString();

  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.saveGraphicsState();

    // Running Header for Page 2+
    if (p > 1) {
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(colors.accentBlue.r, colors.accentBlue.g, colors.accentBlue.b);
      doc.text(`TECHNICAL SPECIFICATION DATASHEET`, margin, 10);

      doc.setFont('Helvetica', 'normal');
      doc.setTextColor(colors.textMuted.r, colors.textMuted.g, colors.textMuted.b);
      doc.text(`—  Feeder: [${feeder.feederNo}] ${feeder.name}`, margin + 55, 10);

      doc.text(`Unit: ${unit.name}`, margin + contentWidth, 10, { align: 'right' });

      doc.setDrawColor(colors.borderLight.r, colors.borderLight.g, colors.borderLight.b);
      doc.setLineWidth(0.3);
      doc.line(margin, 12.5, margin + contentWidth, 12.5);
    }

    // Footer on ALL Pages
    doc.setDrawColor(colors.borderLight.r, colors.borderLight.g, colors.borderLight.b);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 14, margin + contentWidth, pageHeight - 14);

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(colors.textMuted.r, colors.textMuted.g, colors.textMuted.b);

    const footerLeft = `Substation Asset Manager System • Exported By: ${exportedBy} • Generated: ${timestampStr}`;
    doc.text(footerLeft, margin, pageHeight - 8.5);

    doc.setFont('Helvetica', 'bold');
    doc.setTextColor(colors.primary.r, colors.primary.g, colors.primary.b);
    doc.text(`Page ${p} of ${totalPages}`, margin + contentWidth, pageHeight - 8.5, { align: 'right' });

    doc.restoreGraphicsState();
  }

  // Trigger browser download of PDF
  const filename = `${feeder.feederNo.replace(/[^a-z0-9_-]/gi, '_')}_specification_datasheet.pdf`;
  doc.save(filename);
}
