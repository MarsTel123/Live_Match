import { NextRequest, NextResponse } from 'next/server';
import PizZip from 'pizzip';
import fs from 'fs';
import path from 'path';
import type { LeaseContract } from '../../../types';

// Helper: replace the nth occurrence of a substring in a string
function replaceNth(str: string, search: string, replacement: string, n: number): string {
  let count = 0;
  return str.replace(new RegExp(escapeRegExp(search), 'g'), (match) => {
    count++;
    // Each logical placeholder appears twice in XML (once in w:default, once in w:t)
    // So logical occurrence n maps to XML occurrences (n*2 - 1) and (n*2)
    if (count === n * 2 - 1 || count === n * 2) {
      return replacement;
    }
    return match;
  });
}

function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Helper: replace all occurrences of a unique placeholder (appears exactly twice in XML)
function replaceUnique(str: string, search: string, replacement: string): string {
  return str.split(search).join(replacement);
}

// Helper: check/uncheck specific checkboxes by index
function setCheckbox(xml: string, index: number, checked: boolean): string {
  if (!checked) return xml; // Leave unchecked (☐) as is
  
  let count = 0;
  return xml.replace(/☐/g, (match) => {
    if (count === index) {
      count++;
      return '☒';
    }
    count++;
    return match;
  });
}

function formatDate(dateStr: string | undefined): string {
  if (!dateStr) return '___________';
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

function formatCurrency(amount: number | undefined): string {
  if (amount === undefined || amount === null) return '___________';
  return amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export async function POST(request: NextRequest) {
  try {
    const contract: LeaseContract = await request.json();

    // Read the template
    const templatePath = path.join(process.cwd(), 'templates', 'california-lease-agreement.docx');
    const templateContent = fs.readFileSync(templatePath);
    const zip = new PizZip(templateContent);

    // Get document.xml
    let xml = zip.file('word/document.xml')!.asText();

    // ========================================
    // REPLACE UNIQUE PLACEHOLDERS
    // ========================================
    xml = replaceUnique(xml, "[LANDLORD'S NAME]", contract.landlordName || '___________');
    xml = replaceUnique(xml, "[LANDLORD'S ADDRESS]", contract.landlordMailingAddress || '___________');
    xml = replaceUnique(xml, "[TENANT'S NAME]", contract.tenantNames?.join(', ') || '___________');
    xml = replaceUnique(xml, "[TENANT'S ADDRESS]", contract.additionalOccupants?.join(', ') || 'N/A');
    xml = replaceUnique(xml, "[PROPERTY ADDRESS]", contract.propertyAddress || '___________');
    xml = replaceUnique(xml, "[MOVE-IN DATE]", formatDate(contract.earlyMoveInDate));
    xml = replaceUnique(xml, "[PAYPAL E-MAIL]", contract.paypalEmail || '___________');
    xml = replaceUnique(xml, "[E-MAIL/USERNAME]", contract.venmoUsername || '___________');
    xml = replaceUnique(xml, "[E-MAIL/PHONE NUMBER]", contract.zelleContact || '___________');
    xml = replaceUnique(xml, "[PET TYPES]", contract.petTypes || '___________');
    xml = replaceUnique(xml, "[DESCRIBE PARKING FEE]", contract.parkingFeeDescription || 'N/A');
    xml = replaceUnique(xml, "[DESCRIBE FURNISHINGS]", contract.furnishedAreasOther || 'N/A');
    xml = replaceUnique(xml, "[DESCRIBE APPLIANCES]", contract.appliancesOther || 'N/A');
    xml = replaceUnique(xml, "[DESCRIBE UTILITIES &amp; SERVICES]", contract.coveredUtilitiesOther || 'N/A');
    xml = replaceUnique(xml, "[LANDLORD'S NOTICE ADDRESS]", contract.landlordNoticeAddress || '___________');
    xml = replaceUnique(xml, "[TENANT'S NOTICE ADDRESS]", contract.tenantNoticeAddress || '___________');
    xml = replaceUnique(xml, "[ADDITIONAL TERMS &amp; CONDITIONS]", contract.additionalTerms || 'N/A');
    xml = replaceUnique(xml, "[ADDITIONAL DISCLOSURE #1]", contract.additionalDisclosures?.[0] || 'N/A');
    xml = replaceUnique(xml, "[ADDITIONAL DISCLOSURE #2]", contract.additionalDisclosures?.[1] || 'N/A');
    xml = replaceUnique(xml, "[ADDITIONAL DISCLOSURE #3]", contract.additionalDisclosures?.[2] || 'N/A');
    xml = replaceUnique(xml, "[ADDITIONAL DISCLOSURE #4]", contract.additionalDisclosures?.[3] || 'N/A');

    // California Disclosure descriptions
    xml = replaceUnique(xml, "[DESCRIBE THE CARCINOGENIC MATERIAL]", contract.prop65Description || 'N/A');
    xml = replaceUnique(xml, "[DESCRIBE THE DEMOLITION PERMIT]", contract.demolitionPermitDescription || 'N/A');
    xml = replaceUnique(xml, "[DESCRIBE THE DEATH]", contract.deathDescription || 'N/A');
    xml = replaceUnique(xml, "[DESCRIBE ORDNANCE LOCATION]", contract.ordnanceDescription || 'N/A');
    xml = replaceUnique(xml, "[DESCRIBE PESTICIDES USED]", contract.pestControlDescription || 'N/A');
    xml = replaceUnique(xml, "[DESCRIBE UTILITY SHARING]", contract.sharedUtilitiesBillingDescription || 'N/A');

    // ========================================
    // REPLACE [DESCRIBE] (sequential - 2 logical occurrences)
    // ========================================
    // 1st: Residence type other
    xml = replaceNth(xml, '[DESCRIBE]', contract.residenceTypeOther || '___________', 1);
    // 2nd: Other payment method
    xml = replaceNth(xml, '[DESCRIBE]', contract.otherPaymentMethod || '___________', 1);

    // ========================================
    // REPLACE [#] (sequential - 8 logical occurrences)
    // ========================================
    const hashValues = [
      String(contract.bedrooms ?? '___'),                                           // 1: Bedrooms
      String(contract.bathrooms ?? '___'),                                          // 2: Bathrooms
      String(contract.rentDueDay ?? '___'),                                         // 3: Rent due day
      String(contract.depositReturnDays ?? '___'),                                  // 4: Deposit return days
      String(contract.lateFeeInterestRate ?? '___'),                                // 5: Late fee interest rate
      String(contract.petCount ?? '___'),                                           // 6: Pet count
      String(contract.petMaxWeight ?? '___'),                                       // 7: Pet max weight
      String(contract.parkingSpaces ?? '___'),                                      // 8: Parking spaces
    ];
    // Replace from last to first to avoid index shifting
    for (let i = hashValues.length; i >= 1; i--) {
      xml = replaceNth(xml, '[#]', hashValues[i - 1], i);
    }

    // ========================================
    // REPLACE [AMOUNT] (sequential - 14 logical occurrences)
    // ========================================
    const firstMonthRent = contract.monthlyRent ?? 0;
    const secDeposit = contract.hasSecurityDeposit ? (contract.securityDepositAmount ?? 0) : 0;
    const earlyMoveInAmt = contract.allowEarlyMoveIn ? (contract.earlyMoveInProrated ?? 0) : 0;
    const prePayAmt = contract.requiresPrePayment ? (contract.prePaymentAmount ?? 0) : 0;
    const petDepositAmt = contract.petsAllowed ? (contract.petDeposit ?? 0) : 0;
    const totalDue = firstMonthRent + secDeposit + earlyMoveInAmt + prePayAmt + petDepositAmt;

    const amountValues = [
      formatCurrency(contract.monthlyRent),                                          // 1: Monthly Rent
      formatCurrency(contract.securityDepositAmount),                                // 2: Security Deposit
      formatCurrency(contract.lateFeeFixedAmount),                                   // 3: Late Fee Fixed Amount
      formatCurrency(contract.nsfFeeAmount),                                         // 4: NSF Fee
      formatCurrency(contract.earlyMoveInProrated),                                  // 5: Early Move-in Prorated
      formatCurrency(contract.prePaymentAmount),                                     // 6: Pre-Payment Amount
      formatCurrency(contract.petDeposit),                                           // 7: Pet Deposit
      formatCurrency(contract.minCoverageAmount),                                    // 8: Renters Insurance Min Coverage
      formatCurrency(firstMonthRent),                                                // 9: Amount Due: First Month's Rent
      formatCurrency(secDeposit),                                                    // 10: Amount Due: Security Deposit
      formatCurrency(earlyMoveInAmt),                                                // 11: Amount Due: Early Move-in
      formatCurrency(prePayAmt),                                                     // 12: Amount Due: Pre-Payment
      formatCurrency(petDepositAmt),                                                 // 13: Amount Due: Pet Deposit
      formatCurrency(totalDue),                                                      // 14: Amount Due: Total
    ];
    for (let i = amountValues.length; i >= 1; i--) {
      xml = replaceNth(xml, '[AMOUNT]', amountValues[i - 1], i);
    }

    // ========================================
    // REPLACE [START DATE] (sequential - 2 logical occurrences)
    // ========================================
    xml = replaceNth(xml, '[START DATE]', formatDate(contract.leaseStartDate), 1);
    // After first replacement, the remaining is now the 1st occurrence
    xml = replaceNth(xml, '[START DATE]', formatDate(contract.prePaymentStartDate), 1);

    // ========================================
    // REPLACE [END DATE] (sequential - 2 logical occurrences)
    // ========================================
    xml = replaceNth(xml, '[END DATE]', formatDate(contract.leaseEndDate), 1);
    xml = replaceNth(xml, '[END DATE]', formatDate(contract.prePaymentEndDate), 1);

    // ========================================
    // HANDLE CHECKBOXES (☐ → ☒)
    // ========================================
    const checkboxStates: boolean[] = [
      /* 0  */ contract.residenceType === 'apartment',
      /* 1  */ contract.residenceType === 'house',
      /* 2  */ contract.residenceType === 'condo',
      /* 3  */ contract.residenceType === 'other',
      /* 4  */ !contract.hasSecurityDeposit,
      /* 5  */ contract.hasSecurityDeposit,
      /* 6  */ !contract.hasLateFee,
      /* 7  */ contract.hasLateFee,
      /* 8  */ contract.hasLateFee && contract.lateFeeType === 'fixed',
      /* 9  */ contract.hasLateFee && contract.lateFeeType === 'fixed' && contract.lateFeeFixedPer === 'occurrence',
      /* 10 */ contract.hasLateFee && contract.lateFeeType === 'fixed' && contract.lateFeeFixedPer === 'day',
      /* 11 */ contract.hasLateFee && contract.lateFeeType === 'interest',
      /* 12 */ !contract.hasNsfFee,
      /* 13 */ contract.hasNsfFee,
      /* 14 */ !contract.allowEarlyMoveIn,
      /* 15 */ contract.allowEarlyMoveIn,
      /* 16 */ !contract.requiresPrePayment,
      /* 17 */ contract.requiresPrePayment,
      /* 18 */ contract.paymentMethods?.includes('ach') ?? false,
      /* 19 */ contract.paymentMethods?.includes('cash') ?? false,
      /* 20 */ contract.paymentMethods?.includes('check') ?? false,
      /* 21 */ contract.paymentMethods?.includes('credit_card') ?? false,
      /* 22 */ contract.paymentMethods?.includes('paypal') ?? false,
      /* 23 */ contract.paymentMethods?.includes('venmo') ?? false,
      /* 24 */ contract.paymentMethods?.includes('zelle') ?? false,
      /* 25 */ contract.paymentMethods?.includes('other') ?? false,
      /* 26 */ !contract.petsAllowed,
      /* 27 */ contract.petsAllowed,
      /* 28 */ contract.petsAllowed && (contract.petDepositRefundable ?? false),
      /* 29 */ contract.petsAllowed && !(contract.petDepositRefundable ?? true),
      /* 30 */ !contract.smokingAllowed,
      /* 31 */ contract.smokingAllowed,
      /* 32 */ !contract.parkingProvided,
      /* 33 */ contract.parkingProvided,
      /* 34 */ contract.parkingProvided && (!contract.parkingFee || contract.parkingFee === 0),
      /* 35 */ contract.parkingProvided && (contract.parkingFee ?? 0) > 0,
      /* 36 */ !contract.isFurnished,
      /* 37 */ contract.isFurnished,
      /* 38 */ contract.isFurnished && (contract.furnishedAreas?.includes('bathroom') ?? false),
      /* 39 */ contract.isFurnished && (contract.furnishedAreas?.includes('bedroom') ?? false),
      /* 40 */ contract.isFurnished && (contract.furnishedAreas?.includes('dining') ?? false),
      /* 41 */ contract.isFurnished && (contract.furnishedAreas?.includes('kitchen') ?? false),
      /* 42 */ contract.isFurnished && (contract.furnishedAreas?.includes('living') ?? false),
      /* 43 */ contract.isFurnished && (contract.furnishedAreas?.includes('other') ?? false),
      /* 44 */ !contract.hasAppliances,
      /* 45 */ contract.hasAppliances,
      /* 46 */ contract.hasAppliances && (contract.appliances?.includes('ceiling_fans') ?? false),
      /* 47 */ contract.hasAppliances && (contract.appliances?.includes('dishwasher') ?? false),
      /* 48 */ contract.hasAppliances && (contract.appliances?.includes('dryer') ?? false),
      /* 49 */ contract.hasAppliances && (contract.appliances?.includes('disposal') ?? false),
      /* 50 */ contract.hasAppliances && (contract.appliances?.includes('microwave') ?? false),
      /* 51 */ contract.hasAppliances && (contract.appliances?.includes('refrigerator') ?? false),
      /* 52 */ contract.hasAppliances && (contract.appliances?.includes('stove_oven') ?? false),
      /* 53 */ contract.hasAppliances && (contract.appliances?.includes('washer') ?? false),
      /* 54 */ contract.hasAppliances && (contract.appliances?.includes('water_heater') ?? false),
      /* 55 */ contract.hasAppliances && (contract.appliances?.includes('other') ?? false),
      /* 56 */ !contract.landlordCoversUtilities,
      /* 57 */ contract.landlordCoversUtilities,
      /* 58 */ contract.landlordCoversUtilities && (contract.coveredUtilities?.includes('cable') ?? false),
      /* 59 */ contract.landlordCoversUtilities && (contract.coveredUtilities?.includes('gas_oil_propane') ?? false),
      /* 60 */ contract.landlordCoversUtilities && (contract.coveredUtilities?.includes('electricity') ?? false),
      /* 61 */ contract.landlordCoversUtilities && (contract.coveredUtilities?.includes('internet') ?? false),
      /* 62 */ contract.landlordCoversUtilities && (contract.coveredUtilities?.includes('landscaping') ?? false),
      /* 63 */ contract.landlordCoversUtilities && (contract.coveredUtilities?.includes('water_sewer') ?? false),
      /* 64 */ contract.landlordCoversUtilities && (contract.coveredUtilities?.includes('trash') ?? false),
      /* 65 */ contract.landlordCoversUtilities && (contract.coveredUtilities?.includes('other') ?? false),
      /* 66 */ !contract.requiresRentersInsurance,
      /* 67 */ contract.requiresRentersInsurance,
      /* 68 */ !contract.requiresMoveInInspection,
      /* 69 */ contract.requiresMoveInInspection,
      /* 70 */ contract.sublettingPolicy === 'not_allowed',
      /* 71 */ contract.sublettingPolicy === 'with_consent',
      /* 72 */ contract.useLandlordAddressForNotice,
      /* 73 */ !contract.useLandlordAddressForNotice,
      /* 74 */ contract.usePropertyAddressForTenantNotice,
      /* 75 */ !contract.usePropertyAddressForTenantNotice,
      /* 76 */ contract.providesLeadPaintDisclosure,
      /* 77 */ contract.providesEpaPamphlet,
      /* 78 */ contract.providesMoveInChecklist,
      /* 79 */ (contract.additionalDisclosures?.length ?? 0) > 0 && !!contract.additionalDisclosures?.[0],
      /* 80 */ (contract.additionalDisclosures?.length ?? 0) > 1 && !!contract.additionalDisclosures?.[1],
      /* 81 */ (contract.additionalDisclosures?.length ?? 0) > 2 && !!contract.additionalDisclosures?.[2],
      /* 82 */ (contract.additionalDisclosures?.length ?? 0) > 3 && !!contract.additionalDisclosures?.[3],
      /* 83 */ contract.ab1482Exempt,
      /* 84 */ contract.floodAreaStatus === 'no_knowledge',
      /* 85 */ contract.floodAreaStatus === 'aware',
      /* 86 */ contract.previouslyTreatedForMold,
      /* 87 */ contract.methFentanylStatus === 'contaminated_decontaminating',
      /* 88 */ contract.methFentanylStatus === 'contaminated_safe',
      /* 89 */ contract.methFentanylStatus === 'no_knowledge',
      /* 90 */ contract.waterBilling === 'included',
      /* 91 */ contract.waterBilling === 'separately_charged',
    ];

    // Apply checkbox replacements (must go from last to first to preserve indices)
    for (let i = checkboxStates.length - 1; i >= 0; i--) {
      xml = setCheckbox(xml, i, checkboxStates[i]);
    }

    // ========================================
    // SAVE AND RETURN
    // ========================================
    zip.file('word/document.xml', xml);
    const output = zip.generate({
      type: 'uint8array',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });

    const filename = `Lease-Agreement-${contract.propertyAddress?.replace(/[^a-zA-Z0-9]/g, '-') || 'Contract'}.docx`;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return new Response(output as any, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error('Error generating contract DOCX:', error);
    return NextResponse.json(
      { error: 'Failed to generate contract document' },
      { status: 500 }
    );
  }
}
