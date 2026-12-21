import { jsPDF } from 'jspdf';
import { TourPackage, AgencySettings, Invoice, VendorPayment, Vendor, BookingInquiry, InquiryQuotation, PricingTiers, resolveTourPolicies, HotelTierKey } from '../types/tour';
import {
  detectProposalPropertyType,
  formatAssignedNightsLabel,
  formatHotelCategoryLabel,
  getHotelsForTier,
  getPackageAvailableTiers,
} from './hotelCategories';

const GOLD:[number,number,number]=[155,0,0], GOLD_DARK:[number,number,number]=[125,0,0], INK:[number,number,number]=[10,10,10], BODY:[number,number,number]=[68,64,60], MUTED:[number,number,number]=[120,113,108], LINE:[number,number,number]=[231,229,228], SOFT:[number,number,number]=[255,255,255], CREAM:[number,number,number]=[250,248,245], GREEN:[number,number,number]=[13,148,136];

function drawBackground(d: jsPDF, isCover = false, bgColor: [number,number,number] = CREAM) {
  const w = d.internal.pageSize.getWidth();
  const h = d.internal.pageSize.getHeight();
  d.setFillColor(...bgColor);
  d.rect(0, 0, w, h, 'F');
}

const clean=(v:unknown)=>{
  let str = String(v??'');
  return str
    .replace(/[•●]/g,'-')
    .replace(/[–—]/g,'-')
    .replace(/[“”]/g,'"')
    .replace(/[‘’]/g,"'")
    .replace(/₹/g,'INR ')
    .replace(/…/g,'...')
    .replace(/[⭐✨]/g, '*')
    .replace(/[✔✅]/g, 'Yes')
    .replace(/[❌✖]/g, 'No')
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, '')
    .replace(/[\u2600-\u27BF]/g, '')
    .replace(/[✓✗]/g, '');
};
const money=(v:number,c='INR')=>`${c} ${Math.round(v||0).toLocaleString('en-IN')}`;
const getHotelLocation = (hotel: any, pkg: any) => {
  let resolvedLoc = (hotel.location || hotel.city || '').trim();
  if (!resolvedLoc) {
    const hNameLower = (hotel.name || '').toLowerCase();
    if (hNameLower.includes('white water') || hNameLower.includes('pahalgam') || hNameLower.includes('lidder') || hNameLower.includes('chinar')) {
      resolvedLoc = 'Pahalgam';
    } else if (hNameLower.includes('gulmarg') || hNameLower.includes('snowland') || hNameLower.includes('pine palace')) {
      resolvedLoc = 'Gulmarg';
    } else if (hNameLower.includes('sonmarg') || hNameLower.includes('thajwas')) {
      resolvedLoc = 'Sonmarg';
    } else if (hNameLower.includes('katra') || hNameLower.includes('vaishno') || hNameLower.includes('white coral')) {
      resolvedLoc = 'Katra';
    } else if (hNameLower.includes('houseboat') || hNameLower.includes('srinagar') || hNameLower.includes('dal lake') || hNameLower.includes('blanco') || hNameLower.includes('grand kaiser')) {
      resolvedLoc = 'Srinagar';
    }
  }
  return clean(resolvedLoc || hotel.country || pkg.destination);
};
const doc=()=>new jsPDF({orientation:'portrait',unit:'pt',format:'a4',compress:true});
function header(d:jsPDF,a:AgencySettings,label:string,p:number,logoData?:any){
  const w=d.internal.pageSize.getWidth(),h=d.internal.pageSize.getHeight();
  d.setFillColor(...INK);
  d.rect(0,0,w,5,'F');
  
  if (logoData) {
    const aspectRatio = logoData.width / logoData.height;
    const targetHeight = 34; // Increased logo size
    const targetWidth = Math.min(targetHeight * aspectRatio, 180);
    const calculatedHeight = targetWidth / aspectRatio;
    d.addImage(logoData.dataUrl, 'PNG', 28, 12, targetWidth, calculatedHeight, undefined, 'FAST');
    // Removed the "TRAVEL QUOTATION" label text below logo to avoid collision and keep it clean
  } else {
    d.setFont('helvetica','bold');
    d.setFontSize(13);
    d.setTextColor(...INK);
    d.text(clean(a.agencyName || 'Holidays Hunt'),28,26);
    d.setFontSize(8.5);
    d.setTextColor(...GOLD);
    d.text(clean(label).toUpperCase(),28,36);
  }

  d.setFont('helvetica','normal');
  d.setFontSize(8.5);
  d.setTextColor(...BODY);
  const displayEmail = a.email || 'info@holidayshunt.com';
  const displayWebsite = 'holidayshunt.com';
  if(a.phone)d.text(clean(a.phone),w-28,22,{align:'right'});
  d.text(displayEmail,w-28,34,{align:'right'});
  d.text(displayWebsite,w-28,46,{align:'right'});
  
  // Removed the top horizontal line entirely as requested ("Remove this line...")
  
  // Footer with contact details (Keep this)
  d.setDrawColor(...LINE);
  d.setLineWidth(0.5);
  d.line(28, h-26, w-28, h-26);
  d.setFontSize(7.5);
  d.setFont('helvetica', 'normal');
  d.setTextColor(...MUTED);
  d.text('Holidays Hunt Travel and Hospitality Pvt Ltd', 28, h-12);
  const contactStr = [a.phone, 'holidayshunt@gmail.com', 'holidayshunt.com'].filter(Boolean).map(clean).join('  |  ');
  if (contactStr) {
    d.text(contactStr, w/2 + 25, h-12, {align:'center'});
  }
  d.text(`Page ${p}`, w-28, h-12, {align:'right'});
}
function title(d:jsPDF,t:string,y:number,s=16){
  d.setFont('helvetica','bold');
  d.setFontSize(s);
  d.setTextColor(...INK);
  const w=d.internal.pageSize.getWidth();
  const l=d.splitTextToSize(clean(t),w-56);
  d.text(l,28,y,{lineHeightFactor:1.15});
  return y+l.length*s*1.15;
}
function sec(d:jsPDF,t:string,y:number){
  d.setFont('helvetica','bold');
  d.setFontSize(9);
  d.setTextColor(...GOLD);
  d.text(clean(t).toUpperCase(),28,y);
  d.setDrawColor(...GOLD);
  d.setLineWidth(1.5);
  d.line(28,y+4,70,y+4);
  return y+16;
}

function deriveTourMealPlan(
  hotelMealPlan?: string,
  tierMealPlan?: string,
  pkg?: TourPackage | null
): string {
  const explicit = String(hotelMealPlan || '').trim() || String(tierMealPlan || '').trim();
  if (explicit) return explicit;

  const dayMealsSet = new Set<string>();
  if (Array.isArray(pkg?.itinerary)) {
    for (const day of pkg.itinerary) {
      if (Array.isArray(day?.meals)) {
        for (const m of day.meals) {
          const t = String(m || '').trim();
          if (t && !/^none$/i.test(t) && !/^no meal/i.test(t)) {
            dayMealsSet.add(t);
          }
        }
      }
    }
  }
  if (dayMealsSet.size > 0) {
    const ordered = ['Breakfast', 'Lunch', 'Dinner', 'Hi-Tea', 'Evening Snacks'];
    const sorted = Array.from(dayMealsSet).sort((a, b) => {
      const ia = ordered.findIndex((o) => o.toLowerCase() === a.toLowerCase());
      const ib = ordered.findIndex((o) => o.toLowerCase() === b.toLowerCase());
      if (ia === -1 && ib === -1) return a.localeCompare(b);
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
    return sorted.join(' & ');
  }

  return '';
}
function card(d:jsPDF,x:number,y:number,w:number,h:number,fill=SOFT,stroke=LINE){
  // Draw extremely subtle, elegant warm-pink drop shadow
  d.setFillColor(242, 239, 235);
  d.roundedRect(x + 1.5, y + 2, w, h, 6, 6, 'F');
  // Draw the actual card on top
  d.setFillColor(...fill);
  d.setDrawColor(...stroke);
  d.setLineWidth(0.45);
  d.roundedRect(x,y,w,h,6,6,'FD');
}
function para(d:jsPDF,t:string,y:number,width=539,size=9.5){
  d.setFont('helvetica','normal');
  d.setFontSize(size);
  d.setTextColor(...BODY);
  const l=d.splitTextToSize(clean(t),width);
  d.text(l,28,y,{lineHeightFactor:1.35});
  return y+l.length*size*1.35;
}
function bullets(d:jsPDF,items:string[],y:number,width=510){
  d.setFont('helvetica','normal');
  d.setFontSize(9);
  d.setTextColor(...BODY);
  for(const item of items||[]){
    const l=d.splitTextToSize(clean(item),width-16);
    d.setFillColor(...GOLD);
    d.circle(38,y-3,1.5,'F');
    d.text(l,48,y,{lineHeightFactor:1.35});
    y+=Math.max(16,l.length*9*1.35+4);
  }
  return y;
}
function next(d:jsPDF,a:AgencySettings,label:string,p:number,logoData?:any, bgColor: [number,number,number] = CREAM){
  d.addPage();
  drawBackground(d, false, bgColor);
  header(d,a,label,p,logoData);
  return 72;
}

export async function generateQuotationPDF(inq:BookingInquiry,pkg:TourPackage|undefined,q:InquiryQuotation,a:AgencySettings):Promise<void>{
  const d=doc();
  const logoData = await loadBrandLogoData();
  const margin = 28;
  const contentWidth = 539;
  const maxPageHeight = 770; // adjusted for footer

  d.setProperties({title:`Travel Proposal - ${inq.travelerName}`,author:a.agencyName||'Holidays Hunt'});
  let p=1,y=72;
  drawBackground(d,false,SOFT);
  header(d,a,'Travel Quotation & Proposal',p, logoData);

  // Local drawCard WITHOUT watermark as requested
  const drawCard = (docInstance: any, cx: number, cy: number, cw: number, ch: number, fill = SOFT, stroke = LINE) => {
    docInstance.setFillColor(242, 239, 235);
    docInstance.roundedRect(cx + 1.5, cy + 2, cw, ch, 6, 6, 'F');
    docInstance.setFillColor(...fill);
    docInstance.setDrawColor(...stroke);
    docInstance.setLineWidth(0.45);
    docInstance.roundedRect(cx, cy, cw, ch, 6, 6, 'FD');
  };

  const drawSecHeader = (docInstance: any, t: string, cy: number) => {
    if (cy + 40 > maxPageHeight) { p++; cy = next(docInstance, a, 'Travel Proposal', p, logoData, SOFT); }
    docInstance.setFont('helvetica','bold');
    docInstance.setFontSize(9);
    docInstance.setTextColor(...GOLD);
    docInstance.text(clean(t).toUpperCase(), margin, cy);
    docInstance.setDrawColor(...GOLD);
    docInstance.setLineWidth(1.5);
    docInstance.line(margin, cy+4, margin+42, cy+4);
    return cy+16;
  };

  d.setFont('helvetica','bold');
  d.setFontSize(8.5);
  d.setTextColor(...GOLD);
  d.text('PERSONALISED TRAVEL PROPOSAL', margin, y);
  y+=24;
  
  y=title(d,q.packageTitle||pkg?.title||inq.packageTitle||'Custom Holiday',y,15)+4;
  y=para(d,pkg?.tagline||'A thoughtfully designed journey by Holidays Hunt',y,539,9.5)+10;
  
  // Traveller & Validity Card
  drawCard(d, margin, y, contentWidth, 84, SOFT, LINE);
  d.setFont('helvetica','bold');
  d.setFontSize(7.5);
  d.setTextColor(...MUTED);
  d.text('TRAVELLER', margin+10, y+16);
  d.text('PROPOSAL VALIDITY', 320, y+16);
  
  d.setFontSize(11);
  d.setTextColor(...INK);
  d.text(clean(inq.travelerName), margin+10, y+30);
  
  d.setFont('helvetica','normal');
  d.setFontSize(8.5);
  d.setTextColor(...BODY);
  d.text(`Phone: ${clean(inq.phone)}`, margin+10, y+43);
  d.text(`Email: ${clean(inq.email)}`, margin+10, y+54);
  d.text(`${inq.adults||0} Adults  |  ${inq.children||0} Children`, margin+10, y+65);
  
  d.setFont('helvetica','bold');
  d.setFontSize(10);
  d.setTextColor(...GOLD);
  d.text(clean(q.validUntil), 320, y+30);
  
  d.setFont('helvetica','normal');
  d.setFontSize(8.5);
  d.setTextColor(...BODY);
  d.text('Rates subject to availability.', 320, y+43);
  d.text(`Travel date: ${clean(inq.travelDate)}`, 320, y+56);
  y+=110; // proper space
  
  // Snapshot Card with Dynamic Height & Full Multi-line Text Wrapping
  const destVal = q.destination || pkg?.destination || inq.packageTitle || 'Jammu & Kashmir';
  const durVal = q.duration || (pkg ? `${pkg.durationDays} Days / ${pkg.durationNights} Nights` : 'Customized Itinerary');
  
  const parseBulletItems = (input: string | string[]): string[] => {
    if (!input) return [];
    if (Array.isArray(input)) {
      return input.flatMap(i => parseBulletItems(i));
    }
    const str = String(input).trim();
    if (!str) return [];

    let rawList: string[] = [];
    if (str.includes('\n')) {
      rawList = str.split(/\r?\n/);
    } else if (str.includes(';')) {
      rawList = str.split(/;/);
    } else if (/,\s*[A-Za-z0-9\s]+:/.test(str)) {
      // e.g. "Srinagar: Blanco/The Azara, Pahalgam: White Water Resort, Srinagar : Houseboat Harmus/Sheikh Palace"
      rawList = str.split(/,\s*(?=[A-Za-z0-9\s]+:)/);
    } else if (str.includes(',') && !str.includes('(')) {
      const parts = str.split(/,\s*/);
      if (parts.length > 1 && parts.every(p => p.trim().length > 0 && p.trim().length < 60)) {
        rawList = parts;
      } else {
        rawList = [str];
      }
    } else {
      rawList = [str];
    }

    return rawList
      .map(s => s.replace(/^[-•*●\d+.)]\s*/, '').trim())
      .filter(Boolean);
  };

  const hotelCategoryLabel = q.hotelCategory || (q.hotelTierKey ? formatHotelCategoryLabel(q.hotelTierKey) : '');

  let hotelItems: string[] = [];
  if (q.hotels && q.hotels.trim()) {
    hotelItems = parseBulletItems(q.hotels).map((s) =>
      s.replace(/\(2[\s-]*Star\)/gi, '(Budget)').replace(/\b2[\s-]*Star\b/gi, 'Budget')
    );
  } else {
    const fallbackTierHotels = getHotelsForTier(pkg, q.hotelTierKey || hotelCategoryLabel);
    if (fallbackTierHotels.length > 0) {
      hotelItems = fallbackTierHotels.map((h) => {
        const cat = formatHotelCategoryLabel(h.starRating) || hotelCategoryLabel;
        return `${h.location ? h.location + ': ' : ''}${h.name}${h.alternativeHotel ? ' / ' + h.alternativeHotel : ''}${cat ? ` (${cat})` : ''}`;
      });
    } else {
      hotelItems = [
        hotelCategoryLabel
          ? `${hotelCategoryLabel} Category Verified Stays (To Be Confirmed)`
          : 'Verified Category Hotels (As Per Final Confirmation)',
      ];
    }
  }
  if (hotelItems.length === 0) {
    hotelItems = [
      hotelCategoryLabel
        ? `${hotelCategoryLabel} Category Verified Stays`
        : 'Verified Category Hotels',
    ];
  }

  let transItems: string[] = [];
  if (q.cabType && q.cabType.trim()) {
    transItems = parseBulletItems(q.cabType);
  } else if (pkg?.transportation) {
    transItems = parseBulletItems(pkg.transportation);
  } else {
    transItems = ['Dedicated Private AC Chauffeur Vehicle for all transfers & sightseeing'];
  }
  if (transItems.length === 0) {
    transItems = ['Dedicated Private AC Chauffeur Vehicle'];
  }

  // Proposed Package Value Card (No "Journey snapshot" section and no "Commercial proposal" headline)
  const hasDiscount = Boolean(q.discount && Number(q.discount) > 0);
  const baseCardH = hasDiscount ? 74 : 62;

  d.setFont('helvetica', 'normal');
  d.setFontSize(8.5);
  const tripMetaText = `Destination: ${clean(destVal)}   |   Duration: ${clean(durVal)}`;
  const tripMetaLines = d.splitTextToSize(tripMetaText, contentWidth - 24);
  const transMetaText = `Transport & Transfers: ${clean(transItems.join(' | '))}`;
  const transMetaLines = d.splitTextToSize(transMetaText, contentWidth - 24);
  const metaStripH = 12 + (tripMetaLines.length * 11.5) + 4 + (transMetaLines.length * 11.5) + 8;
  const commH = baseCardH + metaStripH;

  if (y + commH + 10 > maxPageHeight) { p++; y = next(d, a, 'Travel Proposal', p, logoData, SOFT); }
  drawCard(d, margin, y, contentWidth, commH, CREAM, GOLD);
  d.setFont('helvetica', 'normal');
  d.setFontSize(8.5);
  d.setTextColor(...MUTED);
  d.text('PROPOSED PACKAGE VALUE', margin + 12, y + 18);

  if (hotelCategoryLabel) {
    const badgeTxt = clean(hotelCategoryLabel.toUpperCase());
    d.setFont('helvetica', 'bold');
    d.setFontSize(8);
    const badgeW = Math.max(66, d.getTextWidth(badgeTxt) + 18);
    const badgeX = margin + contentWidth - badgeW - 12;
    d.setFillColor(253, 242, 242);
    d.setDrawColor(...GOLD);
    d.setLineWidth(0.6);
    d.roundedRect(badgeX, y + 12, badgeW, 18, 4, 4, 'FD');
    d.setTextColor(...GOLD);
    d.text(badgeTxt, badgeX + badgeW / 2, y + 23.5, { align: 'center' });
  }

  d.setFont('helvetica', 'bold');
  d.setFontSize(18);
  d.setTextColor(...GOLD);
  d.text(money(q.finalPrice), margin + 12, y + 38);
  
  if (hasDiscount) {
    d.setFont('helvetica', 'normal');
    d.setFontSize(8.5);
    d.setTextColor(...BODY);
    const baseVal = q.basePrice && q.basePrice > q.finalPrice ? q.basePrice : (q.finalPrice + Number(q.discount));
    d.text(`Base ${money(baseVal)}    Discount ${money(q.discount)}`, margin + 12, y + 52);
    
    d.setFont('helvetica', 'bold');
    d.setFontSize(8);
    d.setTextColor(...GOLD);
    d.text('CUSTOMISED PRICE - CONFIRMATION REQUIRED', margin + 12, y + 65);
  } else {
    d.setFont('helvetica', 'bold');
    d.setFontSize(8);
    d.setTextColor(...GOLD);
    d.text('CUSTOMISED PRICE - CONFIRMATION REQUIRED', margin + 12, y + 53);
  }

  // Divider & Compact Non-Hotel Trip Details (Destination, Duration, Transport)
  const metaDivY = y + baseCardH;
  d.setDrawColor(...LINE);
  d.setLineWidth(0.5);
  d.line(margin + 12, metaDivY, margin + contentWidth - 12, metaDivY);

  let metaCurY = metaDivY + 13;
  d.setFont('helvetica', 'normal');
  d.setFontSize(8.5);
  d.setTextColor(...INK);
  d.text(tripMetaLines, margin + 12, metaCurY, { lineHeightFactor: 1.25 });
  metaCurY += tripMetaLines.length * 11.5 + 4;
  d.setTextColor(...BODY);
  d.text(transMetaLines, margin + 12, metaCurY, { lineHeightFactor: 1.25 });

  y += commH + 26;

  // Structured Accommodation Cards (Hotels & Houseboats with Day-Wise Night Schedule — shown ONCE here)
  const tierPkgHotels = getHotelsForTier(pkg, q.hotelTierKey || hotelCategoryLabel);
  const tierPkgConfig = q.hotelTierKey ? pkg?.pricingTiers?.[q.hotelTierKey] : undefined;
  const structuredEntries = (q.hotelEntries || []).filter((e) => e.name && e.name.trim().length > 0);

  const proposalHotelCards =
    structuredEntries.length > 0
      ? structuredEntries.map((entry) => {
          const cardCat = formatHotelCategoryLabel(entry.starRating) || hotelCategoryLabel;
          const propType: 'hotel' | 'houseboat' =
            entry.propertyType || detectProposalPropertyType(entry.name);
          const stayNightsText = formatAssignedNightsLabel(entry.assignedNights, entry.nights);
          const locText = clean((entry.location || destVal || '').trim());
          const entryRoomType = clean(entry.roomType || tierPkgConfig?.roomType || '').trim();
          const entryMealPlan = clean(deriveTourMealPlan(entry.mealPlan, tierPkgConfig?.mealPlan, pkg)).trim();
          const bulletsList = [
            `Stay Schedule: ${clean(stayNightsText)}`,
            `Location: ${locText}`,
            ...(entry.alternativeHotel && entry.alternativeHotel.trim()
              ? [`Alternative: ${clean(entry.alternativeHotel.trim())}`]
              : []),
            ...(entryRoomType ? [`Room Type: ${entryRoomType}`] : []),
            ...(entryMealPlan ? [`Meal Plan: ${entryMealPlan}`] : []),
            ...(entry.amenities && entry.amenities.length > 0
              ? [`Amenities: ${clean(entry.amenities.join(', '))}`]
              : []),
          ];
          return {
            name: clean(entry.name.trim()),
            propertyType: propType,
            category: cardCat,
            bullets: bulletsList,
          };
        })
      : hotelItems.map((rawLine) => {
          const lineLower = rawLine.toLowerCase();
          const matchedHotel = tierPkgHotels.find(
            (h) => h.name && lineLower.includes(h.name.trim().toLowerCase())
          );
          if (matchedHotel) {
            const cardCat = formatHotelCategoryLabel(matchedHotel.starRating) || hotelCategoryLabel;
            const propType = detectProposalPropertyType(matchedHotel.name, matchedHotel.houseboatDetails);
            const locText = getHotelLocation(matchedHotel, pkg);
            const nightsCount = matchedHotel.nights || 1;
            const matchedRoomType = clean(matchedHotel.roomType || tierPkgConfig?.roomType || '').trim();
            const matchedMealPlan = clean(deriveTourMealPlan(matchedHotel.mealPlan, tierPkgConfig?.mealPlan, pkg)).trim();
            const bulletsList = [
              `Stay Schedule: ${nightsCount} ${nightsCount === 1 ? 'Night' : 'Nights'}`,
              `Location: ${locText}`,
              ...(matchedHotel.alternativeHotel ? [`Alternative: ${clean(matchedHotel.alternativeHotel)}`] : []),
              ...(matchedRoomType ? [`Room Type: ${matchedRoomType}`] : []),
              ...(matchedMealPlan ? [`Meal Plan: ${matchedMealPlan}`] : []),
              ...(matchedHotel.amenities && matchedHotel.amenities.length > 0
                ? [`Amenities: ${clean(matchedHotel.amenities.join(', '))}`]
                : []),
            ];
            return {
              name: clean(matchedHotel.name),
              propertyType: propType,
              category: cardCat,
              bullets: bulletsList,
            };
          }

          // Parse manual line e.g. "Srinagar: [Houseboat] Harmus (3-Star) - 1N"
          const colonIdx = rawLine.indexOf(':');
          const locPart = colonIdx > 0 && colonIdx < 28 ? rawLine.slice(0, colonIdx).trim() : '';
          let restPart = colonIdx > 0 && colonIdx < 28 ? rawLine.slice(colonIdx + 1).trim() : rawLine.trim();
          const typeMatch = restPart.match(/\[(Houseboat|Hotel)\]/i);
          const parsedPropType: 'hotel' | 'houseboat' = typeMatch
            ? (typeMatch[1].toLowerCase() === 'houseboat' ? 'houseboat' : 'hotel')
            : detectProposalPropertyType(restPart, rawLine);
          if (typeMatch) restPart = restPart.replace(typeMatch[0], '').trim();
          const nightsMatch = restPart.match(/\s*[-–]\s*(\d+)\s*N(?:ights?)?\b/i);
          const parsedNights = nightsMatch ? Number(nightsMatch[1]) : 0;
          if (nightsMatch) restPart = restPart.replace(nightsMatch[0], '').trim();
          const catMatch = restPart.match(/\((Budget|3[\s-]*Star|4[\s-]*Star|5[\s-]*Star)\)/i);
          const parsedCat = catMatch ? formatHotelCategoryLabel(catMatch[1]) : hotelCategoryLabel;
          if (catMatch) restPart = restPart.replace(catMatch[0], '').trim();

          const bulletsList: string[] = [];
          if (parsedNights > 0) {
            bulletsList.push(`Stay Schedule: ${parsedNights} ${parsedNights === 1 ? 'Night' : 'Nights'}`);
          }
          if (locPart || destVal) {
            bulletsList.push(`Location: ${clean(locPart || destVal)}`);
          }
          const manualRoomType = clean(tierPkgConfig?.roomType || '').trim();
          const manualMealPlan = clean(deriveTourMealPlan(undefined, tierPkgConfig?.mealPlan, pkg)).trim();
          if (manualRoomType) bulletsList.push(`Room Type: ${manualRoomType}`);
          if (manualMealPlan) bulletsList.push(`Meal Plan: ${manualMealPlan}`);
          return {
            name: clean(restPart || rawLine),
            propertyType: parsedPropType,
            category: parsedCat,
            bullets: bulletsList,
          };
        });

  if (proposalHotelCards.length > 0) {
    if (y + 90 > maxPageHeight) { p++; y = next(d, a, 'Travel Proposal - Accommodation', p, logoData, SOFT); }
    y = drawSecHeader(d, 'Accommodation', y);
    for (const hc of proposalHotelCards) {
      d.setFont('helvetica', 'bold');
      d.setFontSize(10.5);
      const nameMaxW = contentWidth - 175;
      const nameLines = d.splitTextToSize(hc.name, nameMaxW);

      d.setFont('helvetica', 'normal');
      d.setFontSize(9);
      let bulletsH = 0;
      const parsedBullets = hc.bullets.map((b) => {
        const bLines = d.splitTextToSize(clean(b), contentWidth - 44);
        bulletsH += bLines.length * 12 + 4;
        return bLines;
      });

      const hCardH = 16 + (nameLines.length * 13.5) + (parsedBullets.length > 0 ? 6 + bulletsH : 4) + 10;
      if (y + hCardH > maxPageHeight) {
        p++;
        y = next(d, a, 'Travel Proposal - Accommodation', p, logoData, SOFT);
        y = drawSecHeader(d, 'Accommodation (Cont.)', y);
      }

      const isHB = hc.propertyType === 'houseboat';
      drawCard(d, margin, y, contentWidth, hCardH, SOFT, isHB ? [153, 246, 228] : LINE);

      // Top-right badges: [HOTEL / HOUSEBOAT] + [CATEGORY]
      let badgeRightX = margin + contentWidth - 12;
      if (hc.category) {
        const badgeTxt = clean(hc.category.toUpperCase());
        d.setFont('helvetica', 'bold');
        d.setFontSize(7.5);
        const badgeW = Math.max(52, d.getTextWidth(badgeTxt) + 14);
        const badgeX = badgeRightX - badgeW;
        d.setFillColor(253, 242, 242);
        d.setDrawColor(...GOLD);
        d.setLineWidth(0.5);
        d.roundedRect(badgeX, y + 10, badgeW, 16, 4, 4, 'FD');
        d.setTextColor(...GOLD);
        d.text(badgeTxt, badgeX + badgeW / 2, y + 20.5, { align: 'center' });
        badgeRightX = badgeX - 6;
      }

      const typeTxt = isHB ? 'HOUSEBOAT' : 'HOTEL';
      d.setFont('helvetica', 'bold');
      d.setFontSize(7);
      const typeW = Math.max(46, d.getTextWidth(typeTxt) + 14);
      const typeX = badgeRightX - typeW;
      if (isHB) {
        d.setFillColor(240, 253, 250);
        d.setDrawColor(13, 148, 136);
        d.setLineWidth(0.5);
        d.roundedRect(typeX, y + 10, typeW, 16, 4, 4, 'FD');
        d.setTextColor(15, 118, 110);
      } else {
        d.setFillColor(245, 245, 244);
        d.setDrawColor(168, 162, 158);
        d.setLineWidth(0.5);
        d.roundedRect(typeX, y + 10, typeW, 16, 4, 4, 'FD');
        d.setTextColor(68, 64, 60);
      }
      d.text(typeTxt, typeX + typeW / 2, y + 20.3, { align: 'center' });

      d.setFont('helvetica', 'bold');
      d.setFontSize(10.5);
      d.setTextColor(...INK);
      d.text(nameLines, margin + 12, y + 20, { lineHeightFactor: 1.25 });

      let curHY = y + 20 + (nameLines.length * 13.5) + 4;
      d.setFont('helvetica', 'normal');
      d.setFontSize(9);
      d.setTextColor(...BODY);
      parsedBullets.forEach((bLines) => {
        d.setFillColor(isHB ? 13 : GOLD[0], isHB ? 148 : GOLD[1], isHB ? 136 : GOLD[2]);
        d.circle(margin + 16, curHY - 3, 1.8, 'F');
        d.text(bLines, margin + 24, curHY, { lineHeightFactor: 1.3 });
        curHY += bLines.length * 12 + 4;
      });

      y += hCardH + 14;
    }
    y += 12;
  }
  
  // Inclusions & Exclusions Stacked (Dynamic Heights)
  const cleanList = (list: string[]) => {
    const res: string[] = [];
    for (const item of list || []) {
      if (!item) continue;
      const str = String(item);
      const subLines = str.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      for (const line of subLines) {
        const cleaned = line.replace(/^[-•*●\d+.)]\s*/, '').trim();
        if (!cleaned) continue;
        if (res.length > 0 && (cleaned.match(/^[a-z]/) || cleaned.match(/^[0-9]+$/) || cleaned.match(/^[0-9]+\)/) || cleaned.match(/^(or|and)\s/i))) {
          res[res.length - 1] += ' ' + cleaned;
        } else {
          res.push(cleaned);
        }
      }
    }
    return res;
  };
  const incList = cleanList(q.inclusions || []);
  const excList = cleanList(q.exclusions || []);
  
  if (incList.length > 0) {
    let incH = 48;
    d.setFont('helvetica','normal'); d.setFontSize(10.5); // SET FONT FIRST!
    incList.forEach(item => { incH += d.splitTextToSize(clean(item), contentWidth - 40).length * 13.5 + 8; });
    if (y + incH > maxPageHeight) { p++; y = next(d, a, 'Travel Proposal', p, logoData, SOFT); }
    y=drawSecHeader(d,'Inclusions',y);
    drawCard(d, margin, y, contentWidth, incH, SOFT, LINE);
    d.setFillColor(...GOLD); d.roundedRect(margin+10, y+10, 95, 20, 4, 4, 'F');
    d.setFont('helvetica','bold'); d.setFontSize(10); d.setTextColor(255,255,255);
    d.text('INCLUSIONS', margin+57.5, y+24, {align: 'center'});
    
    let curY = y + 44;
    d.setFont('helvetica','normal'); d.setFontSize(10.5); d.setTextColor(...BODY);
    incList.forEach(item => {
      d.setFillColor(...GOLD); d.circle(margin+16, curY - 3, 2.5, 'F');
      const lines = d.splitTextToSize(clean(item), contentWidth - 40);
      d.text(lines, margin+26, curY, { lineHeightFactor: 1.35 });
      curY += lines.length * 13.5 + 8;
    });
    y += incH + 36; // proper space
  }

  if (excList.length > 0) {
    let excH = 48;
    d.setFont('helvetica','normal'); d.setFontSize(10.5); // SET FONT FIRST!
    excList.forEach(item => { excH += d.splitTextToSize(clean(item), contentWidth - 40).length * 13.5 + 8; });
    if (y + excH > maxPageHeight) { p++; y = next(d, a, 'Travel Proposal', p, logoData, SOFT); }
    y=drawSecHeader(d,'Exclusions',y);
    drawCard(d, margin, y, contentWidth, excH, SOFT, LINE);
    d.setFillColor(...GOLD); d.roundedRect(margin+10, y+10, 100, 20, 4, 4, 'F');
    d.setFont('helvetica','bold'); d.setFontSize(10); d.setTextColor(255,255,255);
    d.text('EXCLUSIONS', margin+60, y+24, {align: 'center'});
    
    let curY = y + 44;
    d.setFont('helvetica','normal'); d.setFontSize(10.5); d.setTextColor(...BODY);
    excList.forEach(item => {
      d.setFillColor(...GOLD); d.circle(margin+16, curY - 3, 2.5, 'F');
      const lines = d.splitTextToSize(clean(item), contentWidth - 40);
      d.text(lines, margin+26, curY, { lineHeightFactor: 1.35 });
      curY += lines.length * 13.5 + 8;
    });
    y += excH + 36; // proper space
  }
  
  // Day-by-Day Itinerary (Clean day schedule — all stays are explicitly detailed under ACCOMMODATION above)
  if(pkg?.itinerary?.length){
    if (y + 100 > maxPageHeight) { p++; y = next(d, a, 'Travel Proposal - Itinerary', p, logoData, SOFT); }
    y=drawSecHeader(d,'Day-by-day itinerary',y);
    for(const day of pkg.itinerary){
      const mealsText = Array.isArray(day.meals) && day.meals.length > 0
        ? `Meals Included: ${clean(day.meals.join(', '))}`
        : (typeof day.meals === 'string' && String(day.meals).trim() ? `Meals Included: ${clean(day.meals)}` : '');

      d.setFont('helvetica','bold'); d.setFontSize(10.5); // SET FONT BEFORE SPLIT
      const titleLines = d.splitTextToSize(clean(day.title), contentWidth - 90);
      d.setFont('helvetica','normal'); d.setFontSize(8.5);
      const locLines = day.location ? d.splitTextToSize(`Location: ${clean(day.location)}`, contentWidth - 90) : [];
      d.setFont('helvetica','normal'); d.setFontSize(10);
      const descLines = d.splitTextToSize(clean(day.description||''), contentWidth - 32);

      d.setFont('helvetica', 'bold'); d.setFontSize(8.5);
      const mealLines = mealsText ? d.splitTextToSize(mealsText, contentWidth - 32) : [];

      const topSectionH = Math.max(30, (titleLines.length * 13) + (locLines.length * 11) + 4);
      const mealsSectionH = mealLines.length > 0 ? 10 + (mealLines.length * 11) : 0;
      const dayCardH = 16 + topSectionH + 10 + (descLines.length * 14.5) + mealsSectionH + 14;
      
      if(y + dayCardH > maxPageHeight){
        p++;
        y = next(d, a, 'Travel Proposal - Itinerary', p, logoData, SOFT);
        y = drawSecHeader(d, 'Day-by-day itinerary (Cont.)', y);
      }
      
      drawCard(d, margin, y, contentWidth, dayCardH, SOFT, LINE);
      
      d.setFillColor(...GOLD); d.roundedRect(margin+12, y+14, 54, 20, 4, 4, 'F');
      d.setFont('helvetica','bold'); d.setFontSize(9); d.setTextColor(255,255,255);
      d.text(`DAY ${day.dayNumber}`, margin+39, y+27.5, {align:'center'});
      
      let cy = y + 26;
      d.setFont('helvetica','bold'); d.setFontSize(10.5); d.setTextColor(...INK);
      d.text(titleLines, margin+76, cy, {lineHeightFactor: 1.25});
      cy += titleLines.length * 13;
      
      if (locLines.length > 0) {
        d.setFont('helvetica','normal'); d.setFontSize(8.5); d.setTextColor(...MUTED);
        d.text(locLines, margin+76, cy, {lineHeightFactor: 1.25});
      }
      cy = y + 16 + topSectionH + 10;
      
      d.setFont('helvetica','normal'); d.setFontSize(10); d.setTextColor(...BODY);
      d.text(descLines, margin+16, cy, {lineHeightFactor: 1.45});
      cy += descLines.length * 14.5;

      if (mealLines.length > 0) {
        cy += 8;
        d.setFont('helvetica', 'bold');
        d.setFontSize(8.5);
        d.setTextColor(...MUTED);
        d.text(mealLines, margin + 16, cy, { lineHeightFactor: 1.25 });
      }

      y += dayCardH + 20; // proper space
    }
  }
  
  const { importantNotes: travelerGuidelines, cancellationPolicy } = resolveTourPolicies(pkg);

  const isLegacyOrDuplicateProposalNote = (line: string): boolean => {
    const norm = line.trim().toLowerCase();
    if (!norm) return true;
    if (travelerGuidelines.some((g) => g.trim().toLowerCase() === norm)) return true;
    if (cancellationPolicy.some((c) => c.trim().toLowerCase() === norm)) return true;
    if (
      (norm.includes('valid government') && norm.includes('photo id')) ||
      (norm.includes('check-in') && norm.includes('check-out') && norm.includes('2:00 pm')) ||
      norm.includes('all bookings subject') ||
      norm.includes('ac will be switched off on hilly')
    ) {
      return true;
    }
    return false;
  };

  const extraProposalNotes = String(q.notes || '')
    .split(/[;\r\n]+/)
    .map((s) => s.trim())
    .filter((s) => s && !isLegacyOrDuplicateProposalNote(s));

  if (extraProposalNotes.length > 0) {
    if (y + 80 > maxPageHeight) {
      p++;
      y = next(d, a, 'Travel Proposal - Notes', p, logoData, SOFT);
    }
    y = drawSecHeader(d, 'Proposal notes', y);
    y = para(d, extraProposalNotes.join(' '), y, contentWidth, 9.5) + 12;
  }

  // Policies & Cancellation Terms (matching Tour Brochure policies)
  if (y + 120 > maxPageHeight) {
    p++;
    y = next(d, a, 'Travel Proposal - Policies', p, logoData, SOFT);
  }
  y = drawSecHeader(d, 'Policies & Terms', y);

  const drawProposalPolicyBlock = (titleText: string, contentArray: string[], isHighlight = false) => {
    if (!contentArray || contentArray.length === 0) return;
    d.setFont('helvetica', 'normal');
    d.setFontSize(9.5);
    let contentH = 0;
    const itemLinesList: string[][] = [];
    contentArray.forEach((item) => {
      const lines = d.splitTextToSize(clean(item), contentWidth - 46);
      itemLinesList.push(lines);
      contentH += lines.length * 13 + 8;
    });
    const boxH = 36 + contentH + 10;

    if (y + boxH > maxPageHeight) {
      p++;
      y = next(d, a, 'Travel Proposal - Policies', p, logoData, SOFT);
      y = drawSecHeader(d, 'Policies & Terms (Cont.)', y);
    }

    drawCard(d, margin, y, contentWidth, boxH, isHighlight ? CREAM : SOFT, isHighlight ? GOLD : LINE);

    d.setFont('helvetica', 'bold');
    d.setFontSize(10.5);
    d.setTextColor(isHighlight ? GOLD[0] : INK[0], isHighlight ? GOLD[1] : INK[1], isHighlight ? GOLD[2] : INK[2]);
    d.text(clean(titleText), margin + 14, y + 22);

    let curItemY = y + 40;
    d.setFont('helvetica', 'normal');
    d.setFontSize(9.5);
    d.setTextColor(...BODY);

    itemLinesList.forEach((lines) => {
      d.setFillColor(...GOLD);
      d.circle(margin + 18, curItemY - 3, 2.2, 'F');
      d.text(lines, margin + 28, curItemY, { lineHeightFactor: 1.35 });
      curItemY += lines.length * 13 + 8;
    });

    y += boxH + 16;
  };

  drawProposalPolicyBlock('Important Traveler Notes & Guidelines', travelerGuidelines, true);
  drawProposalPolicyBlock('Cancellation & Refund Terms', cancellationPolicy, false);

  if (y + 84 > maxPageHeight) {
    p++;
    y = next(d, a, 'Travel Proposal', p, logoData, SOFT);
  }

  drawCard(d, margin, y, contentWidth, 76, CREAM, GOLD);
  d.setFont('helvetica','bold');
  d.setFontSize(9.5);
  d.setTextColor(...INK);
  d.text('Ready to confirm?', margin+10, y+20);
  d.setFont('helvetica','normal');
  d.setFontSize(9);
  d.setTextColor(...BODY);
  d.text(d.splitTextToSize(`Reply to this proposal or contact ${clean(a.phone||'')} / ${clean(a.whatsapp||'')} to confirm availability and next steps.`, 510), margin+10, y+36, {lineHeightFactor:1.3});
  d.setFont('helvetica','bold');
  d.setFontSize(9);
  d.setTextColor(...GOLD);
  d.text('Thank you for choosing Holidays Hunt.', margin+10, y+62);
  
  d.save(`Holidays-Hunt-Proposal-${clean(inq.travelerName).replace(/[^a-z0-9]+/gi,'-')}.pdf`);
}
export async function generateInvoicePDF(inv:Invoice,a:AgencySettings):Promise<void>{
  const d=doc();
  const w=d.internal.pageSize.getWidth();
  const h=d.internal.pageSize.getHeight();
  const logoData = await loadBrandLogoData();
  const margin = 28;
  const contentWidth = 539;

  let y = margin;

  d.setFillColor(255, 255, 255);
  d.rect(0, 0, w, h, 'F');

  if (logoData) {
    const aspectRatio = logoData.width / logoData.height;
    const targetHeight = 34; 
    const targetWidth = Math.min(targetHeight * aspectRatio, 180);
    const calculatedHeight = targetWidth / aspectRatio;
    d.addImage(logoData.dataUrl, 'PNG', margin, y, targetWidth, calculatedHeight, undefined, 'FAST');
  } else {
    d.setFont('helvetica', 'bold');
    d.setFontSize(16);
    d.setTextColor(...INK);
    d.text('Holidays Hunt', margin, y + 16);
  }

  const isTax = inv.taxPercent && inv.taxPercent > 0;
  const mainTitle = isTax ? 'TAX INVOICE' : 'INVOICE';
  const subTitle = isTax ? 'Official Tax Invoice' : '';

  d.setFont('helvetica', 'bold');
  d.setFontSize(14);
  d.setTextColor(...GOLD);
  d.text(mainTitle, w - margin, y + 12, { align: 'right' });
  
  d.setFont('helvetica', 'normal');
  d.setFontSize(9);
  d.setTextColor(...MUTED);
  d.text(subTitle, w - margin, y + 26, { align: 'right' });
  
  d.setFont('helvetica', 'bold');
  d.setFontSize(9);
  d.setTextColor(...INK);
  d.text(`Receipt #: ${inv.invoiceNumber}`, w - margin, y + 40, { align: 'right' });

  y += 54;
  d.setDrawColor(...LINE);
  d.setLineWidth(1);
  d.line(margin, y, w - margin, y);
  y += 16;

  // SUMMARY BOX
  d.setDrawColor(...LINE);
  d.setFillColor(250, 250, 250);
  d.roundedRect(margin, y, contentWidth, 36, 6, 6, 'FD');
  
  d.setFont('helvetica', 'bold');
  d.setFontSize(7.5);
  d.setTextColor(...MUTED);
  d.text('ISSUED DATE:', margin + 12, y + 22);
  d.setFont('helvetica', 'bold');
  d.setFontSize(8.5);
  d.setTextColor(...INK);
  d.text(clean(inv.issueDate || ''), margin + 74, y + 22);

  d.setFont('helvetica', 'bold');
  d.setFontSize(7.5);
  d.setTextColor(...MUTED);
  d.text('DUE DATE:', margin + 220, y + 22);
  d.setFont('helvetica', 'bold');
  d.setFontSize(8.5);
  d.setTextColor(...INK);
  d.text(clean(inv.dueDate || ''), margin + 270, y + 22);

  const statusStr = (inv.status || 'PENDING').toUpperCase();
  const isPaid = statusStr.includes('PAID');
  const statusColor = isPaid ? [16, 185, 129] : [245, 158, 11];
  d.setDrawColor(statusColor[0], statusColor[1], statusColor[2]);
  d.setFillColor(255, 255, 255);
  d.roundedRect(w - margin - 100, y + 8, 88, 20, 10, 10, 'FD');
  d.setFont('helvetica', 'bold');
  d.setFontSize(8);
  d.setTextColor(statusColor[0], statusColor[1], statusColor[2]);
  d.text(statusStr, w - margin - 56, y + 21, { align: 'center' });

  y += 56;

  // Measure content for dynamic card heights
  const cardW = (contentWidth - 16) / 2;
  let leftY = y + 40;
  let rightY = y + 40;

  const leftItems = [
    ['Name:', inv.clientName],
    ['Email:', inv.clientEmail],
    ['Phone:', inv.clientPhone],
    ['Travel Date:', inv.travelDate],
  ];
  
  const rightItems = [
    ['Package:', inv.packageTitle || 'Custom Tour'],
    ['Adults:', `${inv.paxAdults || 0}`],
    ['Children:', `${inv.paxChildren || 0}`],
    ['Status:', inv.status],
  ];

  let leftH = 50;
  leftItems.forEach(item => {
    const textLines = d.splitTextToSize(clean(item[1] || '---'), cardW - 72);
    leftH += 16 * textLines.length;
  });

  let rightH = 50;
  rightItems.forEach(item => {
    const textLines = d.splitTextToSize(clean(item[1] || '---'), cardW - 72);
    rightH += 16 * textLines.length;
  });

  const cardsHeight = Math.max(110, leftH, rightH);

  // Left Card (CLIENT DETAILS)
  d.setDrawColor(...LINE);
  d.setFillColor(252, 252, 252);
  d.roundedRect(margin, y, cardW, cardsHeight, 6, 6, 'FD');
  d.setDrawColor(...GOLD);
  d.setLineWidth(4);
  d.line(margin, y + 2, margin + cardW, y + 2);
  
  d.setFont('helvetica', 'bold');
  d.setFontSize(9);
  d.setTextColor(...GOLD);
  d.text('CLIENT DETAILS', margin + 12, y + 20);
  
  leftItems.forEach(item => {
    d.setFont('helvetica', 'bold');
    d.setFontSize(8);
    d.setTextColor(...MUTED);
    d.text(item[0], margin + 12, leftY);
    d.setFont('helvetica', 'bold');
    d.setFontSize(8.5);
    d.setTextColor(...INK);
    const textLines = d.splitTextToSize(clean(item[1] || '---'), cardW - 72);
    d.text(textLines, margin + 60, leftY);
    leftY += 16 * textLines.length;
  });

  // Right Card (INVOICE DETAILS)
  d.setDrawColor(...LINE);
  d.setFillColor(252, 252, 252);
  d.setLineWidth(1);
  d.roundedRect(margin + cardW + 16, y, cardW, cardsHeight, 6, 6, 'FD');
  d.setDrawColor(...INK);
  d.setLineWidth(4);
  d.line(margin + cardW + 16, y + 2, margin + contentWidth, y + 2);

  d.setFont('helvetica', 'bold');
  d.setFontSize(9);
  d.setTextColor(...INK);
  d.text('INVOICE DETAILS', margin + cardW + 16 + 12, y + 20);

  rightItems.forEach(item => {
    d.setFont('helvetica', 'bold');
    d.setFontSize(8);
    d.setTextColor(...MUTED);
    d.text(item[0], margin + cardW + 16 + 12, rightY);
    d.setFont('helvetica', 'bold');
    d.setFontSize(8.5);
    d.setTextColor(...INK);
    const textLines = d.splitTextToSize(clean(item[1] || '---'), cardW - 72);
    d.text(textLines, margin + cardW + 16 + 60, rightY);
    rightY += 16 * textLines.length;
  });

  y += cardsHeight + 20;

  // ITEMS TABLE
  d.setDrawColor(...LINE);
  d.setLineWidth(1);
  d.setFillColor(252, 252, 252);
  
  d.roundedRect(margin, y, contentWidth, 30, 6, 6, 'FD');
  d.setFont('helvetica', 'bold');
  d.setFontSize(8);
  d.setTextColor(...INK);
  d.text('ITEM DESCRIPTION', margin + 12, y + 19);
  d.text('QTY', margin + 360, y + 19);
  d.text('AMOUNT', margin + contentWidth - 12, y + 19, { align: 'right' });
  
  y += 40;

  const cur = inv.currency || 'INR';

  inv.items?.forEach(it => {
    // Page break check for items
    if (y > h - 100) {
      d.addPage();
      d.setFillColor(255, 255, 255);
      d.rect(0, 0, w, h, 'F');
      y = margin + 20;
    }

    d.setFont('helvetica', 'normal');
    d.setFontSize(8.5);
    d.setTextColor(...BODY);
    
    const lines = d.splitTextToSize(clean(it.description), 320);
    d.text(lines, margin + 12, y);
    
    d.text(`${it.quantity}`, margin + 360, y);
    d.setFont('helvetica', 'bold');
    d.setTextColor(...INK);
    d.text(money(it.amount, cur), margin + contentWidth - 12, y, { align: 'right' });
    
    y += lines.length * 16 + 8;
  });

  d.setDrawColor(...LINE);
  d.line(margin, y, margin + contentWidth, y);
  y += 20;

  // Page break check before totals
  if (y > h - 180) {
    d.addPage();
    d.setFillColor(255, 255, 255);
    d.rect(0, 0, w, h, 'F');
    y = margin + 20;
  }

  const tRow = (label: string, val: number, isBold = false, color = INK) => {
    d.setFont('helvetica', isBold ? 'bold' : 'normal');
    d.setFontSize(isBold ? 9 : 8.5);
    d.setTextColor(color[0], color[1], color[2]);
    d.text(label, margin + 300, y);
    d.text(money(val, cur), margin + contentWidth - 12, y, { align: 'right' });
    y += 20;
  };

  tRow('Subtotal', inv.subtotal);
  if (inv.discount > 0) tRow('Discount', -inv.discount);
  if (isTax) tRow(`Tax (${inv.taxPercent}%)`, inv.taxAmount);
  
  y -= 6;
  d.setDrawColor(...LINE);
  d.line(margin + 280, y, margin + contentWidth, y);
  y += 14;
  
  tRow('Total Agreed Value', inv.grandTotal, true);
  tRow('Amount Received (This Receipt)', inv.paidAmount, true, GOLD);
  
  const balColor = inv.balanceDue <= 0 ? [16, 185, 129] : INK;
  const balText = inv.balanceDue <= 0 ? 'NIL (Paid in Full)' : money(inv.balanceDue, cur);
  
  d.setFont('helvetica', 'bold');
  d.setFontSize(9.5);
  d.setTextColor(balColor[0], balColor[1], balColor[2]);
  d.text('Remaining Balance', margin + 300, y);
  d.text(balText, margin + contentWidth - 12, y, { align: 'right' });
  
  y += 40;

  if (y + 100 > h) {
    d.addPage();
    d.setFillColor(255, 255, 255);
    d.rect(0, 0, w, h, 'F');
    y = margin + 20;
  }

  d.setDrawColor(...LINE);
  d.setFillColor(252, 252, 252);
  d.roundedRect(margin, y, contentWidth, 70, 6, 6, 'FD');
  d.setFont('helvetica', 'bold');
  d.setFontSize(8);
  d.setTextColor(...INK);
  d.text('TERMS & RECEIPT ACKNOWLEDGMENT', margin + 12, y + 20);
  
  d.setFont('helvetica', 'normal');
  d.setFontSize(7.5);
  d.setTextColor(...MUTED);
  d.text('• This document serves as an official payment receipt and non-tax acknowledgment for holiday reservations.', margin + 12, y + 36);
  d.text('• Advance installments guarantee hotel allocations, houseboat bookings, and dedicated chauffeur-driven transport.', margin + 12, y + 48);
  d.text('• Remaining balance must be cleared as per itinerary milestones or during initial destination arrival.', margin + 12, y + 60);

  // FOOTER
  d.setDrawColor(...LINE);
  d.line(margin, h - 36, w - margin, h - 36);
  d.setFont('helvetica', 'bold');
  d.setFontSize(8);
  d.setTextColor(...INK);
  d.text('Holidays Hunt Travel and Hospitality Pvt Ltd', margin, h - 22);
  
  d.setFont('helvetica', 'normal');
  d.setFontSize(7);
  d.setTextColor(...MUTED);
  const footContact = `Phone: ${a.phone||''}  |  Email: holidayshunt@gmail.com  |  Website: holidayshunt.com`;
  d.text(footContact, margin, h - 12);
  d.text(`Generated: ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`, w - margin, h - 12, { align: 'right' });

  d.save(`Holidays-Hunt-${inv.invoiceNumber}.pdf`);
}

export async function generateVendorVoucherPDF(pay:VendorPayment,vendor:Vendor|undefined,a:AgencySettings):Promise<void>{
  const d=doc();
  const w=d.internal.pageSize.getWidth();
  const h=d.internal.pageSize.getHeight();
  const logoData = await loadBrandLogoData();
  const margin = 28;
  const contentWidth = 539;

  let y = margin;

  d.setFillColor(255, 255, 255);
  d.rect(0, 0, w, h, 'F');

  if (logoData) {
    const aspectRatio = logoData.width / logoData.height;
    const targetHeight = 34;
    const targetWidth = Math.min(targetHeight * aspectRatio, 180);
    const calculatedHeight = targetWidth / aspectRatio;
    d.addImage(logoData.dataUrl, 'PNG', margin, y, targetWidth, calculatedHeight, undefined, 'FAST');
  } else {
    d.setFont('helvetica', 'bold');
    d.setFontSize(16);
    d.setTextColor(...INK);
    d.text('Holidays Hunt', margin, y + 16);
  }

  d.setFont('helvetica', 'bold');
  d.setFontSize(14);
  d.setTextColor(...GOLD);
  d.text('PAYMENT RECEIPT', w - margin, y + 12, { align: 'right' });
  
  d.setFont('helvetica', 'normal');
  d.setFontSize(9);
  d.setTextColor(...MUTED);
  d.text('Vendor Service & Payment Acknowledgment', w - margin, y + 26, { align: 'right' });
  
  d.setFont('helvetica', 'bold');
  d.setFontSize(9);
  d.setTextColor(...INK);
  d.text(`Receipt #: ${pay.voucherNumber}`, w - margin, y + 40, { align: 'right' });

  y += 54;
  d.setDrawColor(...LINE);
  d.setLineWidth(1);
  d.line(margin, y, w - margin, y);
  y += 16;

  d.setDrawColor(...LINE);
  d.setFillColor(250, 250, 250); 
  d.roundedRect(margin, y, contentWidth, 36, 6, 6, 'FD');
  
  d.setFont('helvetica', 'bold');
  d.setFontSize(7.5);
  d.setTextColor(...MUTED);
  d.text('ISSUED DATE:', margin + 12, y + 22);
  d.setFont('helvetica', 'bold');
  d.setFontSize(8.5);
  d.setTextColor(...INK);
  d.text(clean(pay.serviceDate || ''), margin + 74, y + 22);

  d.setFont('helvetica', 'bold');
  d.setFontSize(7.5);
  d.setTextColor(...MUTED);
  d.text('SERVICE TYPE:', margin + 220, y + 22);
  d.setFont('helvetica', 'bold');
  d.setFontSize(8.5);
  d.setTextColor(...INK);
  d.text(clean(pay.vendorCategory || ''), margin + 290, y + 22);

  const statusStr = (pay.paymentStatus || 'PENDING').toUpperCase();
  const isPaid = statusStr.includes('PAID');
  const statusColor = isPaid ? [16, 185, 129] : [245, 158, 11];
  d.setDrawColor(statusColor[0], statusColor[1], statusColor[2]);
  d.setFillColor(255, 255, 255);
  d.roundedRect(w - margin - 100, y + 8, 88, 20, 10, 10, 'FD');
  d.setFont('helvetica', 'bold');
  d.setFontSize(8);
  d.setTextColor(statusColor[0], statusColor[1], statusColor[2]);
  d.text(statusStr, w - margin - 56, y + 21, { align: 'center' });

  y += 56;

  const cardW = (contentWidth - 16) / 2;
  let leftY = y + 40;
  let rightY = y + 40;

  const leftItems = [
    ['Name:', vendor?.name || pay.vendorName],
    ['Email:', vendor?.email || '---'],
    ['Contact:', vendor?.phone || '---'],
    ['Status:', 'Verified Vendor'],
  ];
  
  const rightItems = [
    ['Details:', pay.serviceDescription || '---'],
    ['Traveler:', pay.travelerName || '---'],
    ['Due Date:', pay.dueDate || '---'],
  ];

  let leftH = 50;
  leftItems.forEach(item => {
    const textLines = d.splitTextToSize(clean(item[1] || '---'), cardW - 72);
    leftH += 16 * textLines.length;
  });

  let rightH = 50;
  rightItems.forEach(item => {
    const textLines = d.splitTextToSize(clean(item[1] || '---'), cardW - 72);
    rightH += 16 * textLines.length;
  });

  const cardsHeight = Math.max(110, leftH, rightH);

  d.setDrawColor(...LINE);
  d.setFillColor(252, 252, 252);
  d.roundedRect(margin, y, cardW, cardsHeight, 6, 6, 'FD');
  d.setDrawColor(...GOLD);
  d.setLineWidth(4);
  d.line(margin, y + 2, margin + cardW, y + 2);
  
  d.setFont('helvetica', 'bold');
  d.setFontSize(9);
  d.setTextColor(...GOLD);
  d.text('VENDOR DETAILS', margin + 12, y + 20);
  
  leftItems.forEach(item => {
    d.setFont('helvetica', 'bold');
    d.setFontSize(8);
    d.setTextColor(...MUTED);
    d.text(item[0], margin + 12, leftY);
    d.setFont('helvetica', 'bold');
    d.setFontSize(8.5);
    d.setTextColor(...INK);
    const textLines = d.splitTextToSize(clean(item[1] || '---'), cardW - 72);
    d.text(textLines, margin + 60, leftY);
    leftY += 16 * textLines.length;
  });

  d.setDrawColor(...LINE);
  d.setFillColor(252, 252, 252);
  d.setLineWidth(1);
  d.roundedRect(margin + cardW + 16, y, cardW, cardsHeight, 6, 6, 'FD');
  d.setDrawColor(...INK);
  d.setLineWidth(4);
  d.line(margin + cardW + 16, y + 2, margin + contentWidth, y + 2);

  d.setFont('helvetica', 'bold');
  d.setFontSize(9);
  d.setTextColor(...INK);
  d.text('SERVICE RESERVATION', margin + cardW + 16 + 12, y + 20);

  rightItems.forEach(item => {
    d.setFont('helvetica', 'bold');
    d.setFontSize(8);
    d.setTextColor(...MUTED);
    d.text(item[0], margin + cardW + 16 + 12, rightY);
    d.setFont('helvetica', 'bold');
    d.setFontSize(8.5);
    d.setTextColor(...INK);
    const textLines = d.splitTextToSize(clean(item[1] || '---'), cardW - 72);
    d.text(textLines, margin + cardW + 16 + 60, rightY);
    rightY += 16 * textLines.length;
  });

  y += cardsHeight + 20;

  if (y > h - 220) {
    d.addPage();
    d.setFillColor(255, 255, 255);
    d.rect(0, 0, w, h, 'F');
    y = margin + 20;
  }

  d.setDrawColor(...LINE);
  d.setLineWidth(1);
  d.setFillColor(252, 252, 252);
  
  d.roundedRect(margin, y, contentWidth, 30, 6, 6, 'FD');
  d.setFont('helvetica', 'bold');
  d.setFontSize(8);
  d.setTextColor(...INK);
  d.text('PAYMENT DESCRIPTION', margin + 12, y + 19);
  d.text('RECORD REF', margin + 260, y + 19);
  d.text('AMOUNT (INR)', margin + contentWidth - 12, y + 19, { align: 'right' });
  
  y += 46;

  d.setFont('helvetica', 'bold');
  d.setFontSize(8.5);
  d.setTextColor(...BODY);
  d.text('Total Agreed Vendor Service Value', margin + 12, y);
  
  d.setFont('helvetica', 'normal');
  d.setTextColor(...MUTED);
  d.text(`Voucher ${pay.voucherNumber}`, margin + 260, y);

  d.setFont('helvetica', 'bold');
  d.setTextColor(...INK);
  d.text(money(pay.totalAmount), margin + contentWidth - 12, y, { align: 'right' });
  
  y += 30;

  d.setFont('helvetica', 'bold');
  d.setTextColor(...GOLD);
  d.text('Amount Received & Acknowledged (This Receipt)', margin + 12, y);
  
  d.setFont('helvetica', 'normal');
  d.setTextColor(...MUTED);
  d.text(pay.paymentMode || 'Bank Transfer', margin + 260, y);

  d.setFont('helvetica', 'bold');
  d.setTextColor(...GOLD);
  d.text(money(pay.paidAmount), margin + contentWidth - 12, y, { align: 'right' });
  
  y += 30;

  const balColor = pay.balanceAmount <= 0 ? [16, 185, 129] : INK;
  const balText = pay.balanceAmount <= 0 ? 'NIL (Paid in Full)' : money(pay.balanceAmount);

  d.setFont('helvetica', 'bold');
  d.setTextColor(...INK);
  d.text('Remaining Balance Payable', margin + 12, y);

  d.setFont('helvetica', 'bold');
  d.setTextColor(balColor[0], balColor[1], balColor[2]);
  d.text(balText, margin + contentWidth - 12, y, { align: 'right' });

  y += 50;

  if (y + 100 > h) {
    d.addPage();
    d.setFillColor(255, 255, 255);
    d.rect(0, 0, w, h, 'F');
    y = margin + 20;
  }

  d.setDrawColor(...LINE);
  d.setFillColor(252, 252, 252);
  d.roundedRect(margin, y, contentWidth, 70, 6, 6, 'FD');
  d.setFont('helvetica', 'bold');
  d.setFontSize(8);
  d.setTextColor(...INK);
  d.text('TERMS & RECEIPT ACKNOWLEDGMENT', margin + 12, y + 20);
  
  d.setFont('helvetica', 'normal');
  d.setFontSize(7.5);
  d.setTextColor(...MUTED);
  d.text('• This document serves as an official payment receipt and non-tax acknowledgment for vendor services.', margin + 12, y + 36);
  d.text('• Payments are processed based on mutually agreed service levels and completion timelines.', margin + 12, y + 48);
  if (pay.notes) {
    d.text(`• Note: ${clean(pay.notes)}`, margin + 12, y + 60);
  }

  // FOOTER
  d.setDrawColor(...LINE);
  d.line(margin, h - 36, w - margin, h - 36);
  d.setFont('helvetica', 'bold');
  d.setFontSize(8);
  d.setTextColor(...INK);
  d.text('Holidays Hunt Travel and Hospitality Pvt Ltd', margin, h - 22);
  
  d.setFont('helvetica', 'normal');
  d.setFontSize(7);
  d.setTextColor(...MUTED);
  const footContact = `Phone: ${a.phone||''}  |  Email: holidayshunt@gmail.com  |  Website: holidayshunt.com`;
  d.text(footContact, margin, h - 12);
  d.text(`Generated: ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`, w - margin, h - 12, { align: 'right' });

  d.save(`Holidays-Hunt-${clean(pay.voucherNumber)}.pdf`);
}

const DESTINATION_IMAGES: Record<string, string> = {
  srinagar: 'https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=600&q=80',
  dal_lake: 'https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=600&q=80',
  houseboat: 'https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=600&q=80',
  gulmarg: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=600&q=80',
  gondola: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=600&q=80',
  pahalgam: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80',
  sonmarg: 'https://images.unsplash.com/photo-1566838217578-1903568a76d9?auto=format&fit=crop&w=600&q=80',
  kashmir: 'https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=600&q=80',
  shimla: 'https://images.unsplash.com/photo-1605649487212-47bdab064df7?auto=format&fit=crop&w=600&q=80',
  manali: 'https://images.unsplash.com/photo-1605649487212-47bdab064df7?auto=format&fit=crop&w=600&q=80',
  dharamshala: 'https://images.unsplash.com/photo-1597074866923-dc0589db5137?auto=format&fit=crop&w=600&q=80',
};

function getBestImage(title: string, location: string): string {
  const t = (title + ' ' + location).toLowerCase();
  if (t.includes('gondola') || t.includes('gulmarg')) return DESTINATION_IMAGES.gulmarg;
  if (t.includes('pahalgam') || t.includes('lidder')) return DESTINATION_IMAGES.pahalgam;
  if (t.includes('sonmarg') || t.includes('thajiwas')) return DESTINATION_IMAGES.sonmarg;
  if (t.includes('shikara') || t.includes('dal lake') || t.includes('houseboat')) return DESTINATION_IMAGES.dal_lake;
  if (t.includes('srinagar')) return DESTINATION_IMAGES.srinagar;
  if (t.includes('shimla')) return DESTINATION_IMAGES.shimla;
  if (t.includes('manali') || t.includes('solang')) return DESTINATION_IMAGES.manali;
  if (t.includes('dharamshala') || t.includes('mcleod')) return DESTINATION_IMAGES.dharamshala;
  return DESTINATION_IMAGES.kashmir;
}

function getImageData(url: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/jpeg', 0.8));
          return;
        }
      } catch (e) {
        // ignore
      }
      resolve(null);
    };
    img.onerror = () => resolve(null);
    setTimeout(() => resolve(null), 3000);
  });
}

function drawLandscapePlaceholder(d: jsPDF, x: number, y: number, w: number, h: number, label: string) {
  d.setFillColor(244, 241, 236);
  d.setDrawColor(155, 0, 0);
  d.setLineWidth(0.4);
  d.roundedRect(x, y, w, h, 4, 4, 'FD');
  
  const cx = x + w / 2;
  const cy = y + h / 2;
  
  // Center peak
  d.line(cx - 30, cy + 15, cx, cy - 25);
  d.line(cx, cy - 25, cx + 30, cy + 15);
  // Left peak
  d.line(cx - 45, cy + 15, cx - 15, cy - 10);
  d.line(cx - 15, cy - 10, cx + 15, cy + 15);
  // Right peak
  d.line(cx - 15, cy + 15, cx + 15, cy - 5);
  d.line(cx + 15, cy - 5, cx + 45, cy + 15);
  
  d.circle(cx + 15, cy - 15, 6, 'D');
  
  d.setFont('helvetica', 'italic');
  d.setFontSize(7.5);
  d.setTextColor(132, 120, 113);
  d.text(clean(label).toUpperCase().slice(0, 24), cx, cy + 32, { align: 'center' });
}

async function loadBrandLogoData(): Promise<{ dataUrl: string; width: number; height: number; format: string } | null> {
  const sources = ['/holidayshunt-logo.png', '/holidays-hunt-travel-logo.png', '/logo-holidays-hunt-v3.png', '/logo.png'];
  for (const src of sources) {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.crossOrigin = 'anonymous';
        image.onload = () => resolve(image);
        image.onerror = (e) => reject(e);
        image.src = src;
      });

      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const dataUrl = canvas.toDataURL('image/png');
          return {
            dataUrl,
            width: img.naturalWidth,
            height: img.naturalHeight,
            format: 'PNG',
          };
        }
      }
    } catch {
      // Continue to next fallback source
    }
  }
  return null;
}

export async function generateTourPDF(pkg:TourPackage,a:AgencySettings,onProgress?:(status:string)=>void, selectedTierKey?: HotelTierKey):Promise<void>{
  onProgress?.('Preparing official mobile tour brochure...');
  
  const w = 430;
  const margin = 18;
  const contentWidth = w - (margin * 2);

  const availableTiers = getPackageAvailableTiers(pkg);
  const effectiveTierKey: HotelTierKey | undefined = selectedTierKey || availableTiers[0]?.key;
  const activeCategoryLabel = effectiveTierKey ? formatHotelCategoryLabel(effectiveTierKey) : '';
  const selectedTierObj = effectiveTierKey ? pkg.pricingTiers?.[effectiveTierKey] : undefined;
  const activeHotels = getHotelsForTier(pkg, effectiveTierKey);
  const hasTierNamedHotelsFallback = activeHotels.length === 0 && Boolean(selectedTierObj?.hotelNames?.trim());

  // Load brand logo if available
  const logoData = await loadBrandLogoData();

  // Helper for drawing cards
  const drawCard = (docInstance: jsPDF, cx: number, cy: number, cw: number, ch: number, fill = SOFT, stroke = LINE, withWatermark = false) => {
    docInstance.setFillColor(242, 239, 235); // subtle drop shadow
    docInstance.roundedRect(cx + 2, cy + 3, cw, ch, 8, 8, 'F');
    docInstance.setFillColor(...fill);
    docInstance.setDrawColor(...stroke);
    docInstance.setLineWidth(0.8);
    docInstance.roundedRect(cx, cy, cw, ch, 8, 8, 'FD');
    
    // Add Watermark if logo exists and requested
    if (withWatermark && logoData) {
      try {
        const gs = new (docInstance as any).GState({ opacity: 0.07 });
        docInstance.setGState(gs);
        const targetHeight = Math.min(ch * 0.4, 60); // Don't let watermark get too large
        const aspectRatio = logoData.width / logoData.height;
        const targetWidth = targetHeight * aspectRatio;
        
        // Calculate center offset for 40-degree rotation so it stays in the box
        const angleDeg = 40;
        const angleRad = angleDeg * Math.PI / 180;
        const dx = (targetWidth / 2) * Math.cos(angleRad) - (targetHeight / 2) * Math.sin(angleRad);
        const dy = (targetWidth / 2) * Math.sin(angleRad) + (targetHeight / 2) * Math.cos(angleRad);
        const imgX = (cx + cw / 2) - dx;
        const imgY = (cy + ch / 2) - dy;

        docInstance.addImage(
          logoData.dataUrl, 
          'PNG', 
          imgX, 
          imgY, 
          targetWidth, 
          targetHeight, 
          undefined, 
          'FAST',
          angleDeg
        );
        docInstance.setGState(new (docInstance as any).GState({ opacity: 1.0 }));
      } catch (e) {
        // Fallback if GState is unavailable
      }
    }
  };

  const drawSecHeader = (docInstance: jsPDF, secTitle: string, sy: number) => {
    docInstance.setFont('helvetica','bold');
    docInstance.setFontSize(14);
    docInstance.setTextColor(...GOLD);
    docInstance.text(clean(secTitle).toUpperCase(), margin, sy);
    docInstance.setDrawColor(...GOLD);
    docInstance.setLineWidth(2.5);
    docInstance.line(margin, sy + 6, margin + 80, sy + 6);
    return sy + 24;
  };

  // 1. Calculate dynamic total height using a temporary doc instance
  const tempD = new jsPDF({ unit: 'pt', format: [w, 20000] });
  let calcY = 40;

  calcY += 60; // Header area
  calcY += 32; // Category & duration (spaced generously to avoid touch)

  tempD.setFont('helvetica', 'bold');
  tempD.setFontSize(22);
  const titleLines = tempD.splitTextToSize(clean(pkg.title), contentWidth);
  calcY += titleLines.length * 26 + 12;

  tempD.setFont('helvetica', 'normal');
  tempD.setFontSize(12);
  const overviewText = pkg.overview || pkg.tagline || 'A thoughtfully crafted journey by Holidays Hunt.';
  const overviewLines = tempD.splitTextToSize(clean(overviewText), contentWidth);
  calcY += overviewLines.length * 16 + 24;

  calcY += 200 + 24; // Snapshot card (2x2 grid, conservative dynamic max)
  tempD.setFont('helvetica','normal');
  tempD.setFontSize(11);
  const hotelSummaryNamesCalc = activeHotels.length > 0
    ? activeHotels.map(h => `${h.name}${h.alternativeHotel ? ` / ${h.alternativeHotel}` : ''} (${getHotelLocation(h, pkg)})`).join(', ')
    : (selectedTierObj?.hotelNames?.trim() || 'Verified Accommodations & Stays');
  const hLinesCalc = tempD.splitTextToSize(`Hotels: ${clean(hotelSummaryNamesCalc)}`, contentWidth - 52);
  const resolvedMealPlanCalc = deriveTourMealPlan(activeHotels[0]?.mealPlan, selectedTierObj?.mealPlan, pkg);
  const mLinesCalc = resolvedMealPlanCalc ? tempD.splitTextToSize(`Meals: ${clean(resolvedMealPlanCalc)}`, contentWidth - 52) : [];
  const resolvedCabCalc = selectedTierObj?.cabType?.trim() || pkg.transportation;
  const hasCabCalc = Boolean(resolvedCabCalc && String(resolvedCabCalc).trim() && !/none|not included|no cab|without cab/i.test(String(resolvedCabCalc)));
  const cLinesCalc = hasCabCalc ? tempD.splitTextToSize(`Cab: ${clean(resolvedCabCalc)}`, contentWidth - 52) : [];
  const detailsCardHCalc = 40 + 18 + (hLinesCalc.length * 14.5 + 8) + (mLinesCalc.length > 0 ? (mLinesCalc.length * 14.5 + 8) : 0) + (cLinesCalc.length > 0 ? (cLinesCalc.length * 14.5 + 8) : 0) + 14;
  calcY += 24 + detailsCardHCalc + 24; // Pricing & Inclusions card

  if (activeHotels.length > 0) {
    calcY += 24;
    for (const hotel of activeHotels) {
      tempD.setFont('helvetica', 'bold');
      tempD.setFontSize(12.5);
      const hotelCatBadge = formatHotelCategoryLabel(hotel.starRating) || activeCategoryLabel;
      const nameMaxWCalc = hotelCatBadge ? contentWidth - 115 : contentWidth - 32;
      const nameLines = tempD.splitTextToSize(clean(hotel.name), nameMaxWCalc);

      const locText = getHotelLocation(hotel, pkg);
      const stayLabel =
        hotel.assignedNights && hotel.assignedNights.length > 0
          ? formatAssignedNightsLabel(hotel.assignedNights, hotel.nights)
          : `${hotel.nights || 1} ${(hotel.nights || 1) === 1 ? 'Night' : 'Nights'}`;
      const propType =
        hotel.propertyType || detectProposalPropertyType(hotel.name, hotel.houseboatDetails);
      const hotelRoomTypeCalc = clean(hotel.roomType || selectedTierObj?.roomType || '').trim();
      const hotelMealPlanCalc = clean(deriveTourMealPlan(hotel.mealPlan, selectedTierObj?.mealPlan, pkg)).trim();
      const hotelBullets = [
        ...(hotel.alternativeHotel ? [`Alternative: ${clean(hotel.alternativeHotel)}`] : []),
        `Location & Stay: ${locText} (${stayLabel})`,
        ...(propType === 'houseboat' ? ['Property Type: Houseboat'] : []),
        ...(hotelRoomTypeCalc ? [`Room Type: ${hotelRoomTypeCalc}`] : []),
        ...(hotelMealPlanCalc ? [`Meal Plan: ${hotelMealPlanCalc}`] : []),
      ];
      if (hotel.amenities && hotel.amenities.length > 0) {
        hotelBullets.push(`Amenities: ${clean(hotel.amenities.join(', '))}`);
      }

      tempD.setFont('helvetica', 'normal');
      tempD.setFontSize(10.5);
      let bulletsH = 0;
      hotelBullets.forEach(b => {
        const bLines = tempD.splitTextToSize(b, contentWidth - 52);
        bulletsH += bLines.length * 14.5 + 8;
      });
      const hCardH = 18 + (nameLines.length * 15.5) + 10 + bulletsH + 12;
      calcY += hCardH + 16;
    }
    calcY += 12;
  } else if (hasTierNamedHotelsFallback) {
    calcY += 24;
    tempD.setFont('helvetica', 'bold');
    tempD.setFontSize(12.5);
    const tierNameLinesCalc = tempD.splitTextToSize(clean(selectedTierObj!.hotelNames!), contentWidth - 115);
    tempD.setFont('helvetica', 'normal');
    tempD.setFontSize(10.5);
    const tierRoomTypeCalc = clean(selectedTierObj?.roomType || '').trim();
    const tierMealPlanCalc = clean(deriveTourMealPlan(undefined, selectedTierObj?.mealPlan, pkg)).trim();
    const fallbackBullets = [
      ...(tierRoomTypeCalc ? [`Room Type: ${tierRoomTypeCalc}`] : []),
      ...(tierMealPlanCalc ? [`Meal Plan: ${tierMealPlanCalc}`] : []),
    ];
    let bulletsH = 0;
    fallbackBullets.forEach((b) => {
      bulletsH += tempD.splitTextToSize(b, contentWidth - 52).length * 14.5 + 8;
    });
    calcY += (18 + tierNameLinesCalc.length * 15.5 + 10 + bulletsH + 12) + 16 + 12;
  }

  calcY += 24; // Inclusions header
  const incList = pkg.inclusions && pkg.inclusions.length > 0 ? pkg.inclusions : ['Verified hotel stays as per itinerary.', 'Private air-conditioned chauffeur vehicle.', 'Sightseeing transfers and toll taxes.'];
  const excList = pkg.exclusions && pkg.exclusions.length > 0 ? pkg.exclusions : ['Airfares or train tickets.', 'Personal expenses, tips, and laundry.', 'Adventure activity charges or monument entry fees.'];
  
  tempD.setFont('helvetica', 'normal');
  tempD.setFontSize(11);
  let incH = 56;
  incList.forEach(item => {
    incH += tempD.splitTextToSize(clean(item), contentWidth - 48).length * 14 + 10;
  });
  let excH = 56;
  excList.forEach(item => {
    excH += tempD.splitTextToSize(clean(item), contentWidth - 48).length * 14 + 10;
  });
  calcY += incH + 16 + excH + 24; // Stacked vertically

  if (pkg.itinerary && pkg.itinerary.length > 0) {
    calcY += 24; // Itinerary header
    for (const day of pkg.itinerary) {
      tempD.setFont('helvetica', 'bold');
      tempD.setFontSize(13);
      const titleLines = tempD.splitTextToSize(clean(day.title), contentWidth - 100);
      
      tempD.setFont('helvetica', 'normal');
      tempD.setFontSize(10.5);
      const locLines = tempD.splitTextToSize(`Location: ${clean(day.location)}`, contentWidth - 100);
      
      tempD.setFont('helvetica', 'normal');
      tempD.setFontSize(11.5);
      const descLines = tempD.splitTextToSize(clean(day.description || ''), contentWidth - 32);
      
      const hotelStayText = day.meals?.length ? `Meals: ${day.meals.join(', ')}` : '';
      tempD.setFont('helvetica', 'italic');
      tempD.setFontSize(10.5);
      const stayLines = hotelStayText ? tempD.splitTextToSize(hotelStayText, contentWidth - 32) : [];
      
      const topSectionH = Math.max(30, (titleLines.length * 14) + (locLines.length * 12) + 8);
      const dayCardH = 16 + topSectionH + 12 + (descLines.length * 16) + (stayLines.length ? stayLines.length * 14 + 8 : 0) + 16;
      calcY += dayCardH + 24; // ensure ample spacing between day cards
    }
  }

  calcY += 24; // Policies header
  const { importantNotes: travelerGuidelines, cancellationPolicy } = resolveTourPolicies(pkg);

  const getPolicyBoxH = (arr: string[]) => {
    tempD.setFont('helvetica', 'normal');
    tempD.setFontSize(10.5);
    let h = 40;
    arr.forEach(item => {
      const lines = tempD.splitTextToSize(clean(item), contentWidth - 52);
      h += lines.length * 14.5 + 10;
    });
    return h + 12 + 16;
  };

  calcY += getPolicyBoxH(travelerGuidelines);
  calcY += getPolicyBoxH(cancellationPolicy);

  const totalHeight = calcY + 260; // Clean bottom margin without excess whitespace

  // 2. Initialize final continuous mobile PDF document
  const d = new jsPDF({ orientation: 'portrait', unit: 'pt', format: [w, totalHeight], compress: true });
  d.setProperties({title:`Tour Brochure - ${pkg.title}`,author:a.agencyName||'Holidays Hunt'});

  // Background
  d.setFillColor(255, 255, 255);
  d.rect(0, 0, w, totalHeight, 'F');

  // Top Dark Bar
  d.setFillColor(...INK);
  d.rect(0, 0, w, 8, 'F');

  if (logoData) {
    const aspectRatio = logoData.width / logoData.height;
    const targetHeight = 32;
    const targetWidth = Math.min(targetHeight * aspectRatio, 200);
    const calculatedHeight = targetWidth / aspectRatio;
    d.addImage(logoData.dataUrl, 'PNG', margin, 24, targetWidth, calculatedHeight, undefined, 'FAST');
  } else {
    // Brand Header Text Fallback
    d.setFont('helvetica', 'bold');
    d.setFontSize(22);
    d.setTextColor(...INK);
    d.text('Holidays Hunt', margin, 46);
  }

  d.setFont('helvetica', 'bold');
  d.setFontSize(10);
  d.setTextColor(...INK);
  if (a.phone) d.text(clean(a.phone), w - margin, 50, { align: 'right' });
  d.setFont('helvetica', 'normal');
  d.setTextColor(...MUTED);
  if (a.email) d.text(clean(a.email), w - margin, 66, { align: 'right' });

  d.setDrawColor(...LINE);
  d.setLineWidth(1);
  d.line(margin, 84, w - margin, 84);

  let y = 110;

  // Category & Duration Badge
  d.setFont('helvetica','bold');
  d.setFontSize(10);
  d.setTextColor(...GOLD);
  d.text(`TOUR PACKAGE: ${clean(pkg.category || 'Verified Tour').toUpperCase()}`, margin, y);
  d.setFont('helvetica','normal');
  d.setFontSize(10);
  d.setTextColor(...MUTED);
  d.text(`${pkg.durationDays}D / ${pkg.durationNights}N`, w - margin, y, { align: 'right' });
  y += 32; // Increased space between category and title so they never touch

  // Tour Title
  d.setFont('helvetica', 'bold');
  d.setFontSize(22);
  d.setTextColor(...INK);
  d.text(titleLines, margin, y, { lineHeightFactor: 1.25 });
  y += titleLines.length * 26 + 12;

  // Overview / Tagline
  d.setFont('helvetica', 'normal');
  d.setFontSize(12);
  d.setTextColor(...BODY);
  d.text(overviewLines, margin, y, { lineHeightFactor: 1.45 });
  y += overviewLines.length * 16 + 24;

  // Specifications Snapshot Card (2x2 Grid)
  const specs = [
    ['DESTINATION', clean(pkg.destination)],
    ['TOUR TYPE', clean(pkg.tourType||'Private Tour')],
    ['START / END', `${clean(pkg.startLocation||'')} to ${clean(pkg.endLocation||'')}`],
    ['BEST TIME', clean(pkg.bestTimeToVisit||'Year-round')]
  ];
  
  // Calculate dynamic height for spec card
  let maxCol1H = 0;
  let maxCol2H = 0;
  
  d.setFont('helvetica','bold');
  d.setFontSize(11.5);
  specs.forEach((s, i) => {
    const isRight = i % 2 !== 0;
    const padding = isRight ? 32 : 16;
    const valLines = d.splitTextToSize(clean(s[1]), (contentWidth / 2) - padding);
    const h = 20 + (valLines.length * 14); // Label height + value height
    if (i < 2) {
        maxCol1H = Math.max(maxCol1H, h);
    } else {
        maxCol2H = Math.max(maxCol2H, h);
    }
  });
  const specCardH = maxCol1H + maxCol2H + 40;

  drawCard(d, margin, y, contentWidth, specCardH);
  
  specs.forEach((s, i) => {
    const isRight = i % 2 !== 0;
    const isBottom = i >= 2;
    const sx = margin + 16 + (isRight ? (contentWidth / 2) : 0);
    const sy = y + 24 + (isBottom ? maxCol1H + 16 : 0);
    const padding = isRight ? 32 : 16;
    
    d.setFont('helvetica','bold');
    d.setFontSize(9);
    d.setTextColor(...MUTED);
    d.text(s[0], sx, sy);
    d.setFont('helvetica','bold');
    d.setFontSize(11.5);
    d.setTextColor(...INK);
    const valLines = d.splitTextToSize(clean(s[1]), (contentWidth / 2) - padding);
    d.text(valLines, sx, sy + 14, { lineHeightFactor: 1.15 });
  });
  y += specCardH + 24;

  // Package Pricing & Inclusions Card
  y = drawSecHeader(d, 'Package Pricing & Inclusions', y);
  d.setFont('helvetica','normal');
  d.setFontSize(11);
  const hotelSummaryNames = activeHotels.length > 0 
    ? activeHotels.map(h => `${h.name}${h.alternativeHotel ? ` / ${h.alternativeHotel}` : ''} (${getHotelLocation(h, pkg)})`).join(', ')
    : (selectedTierObj?.hotelNames?.trim() || 'Verified Accommodations & Stays');
  const hLines = d.splitTextToSize(`Hotels: ${clean(hotelSummaryNames)}`, contentWidth - 52);
  const resolvedMealPlan = deriveTourMealPlan(activeHotels[0]?.mealPlan, selectedTierObj?.mealPlan, pkg);
  const mLines = resolvedMealPlan ? d.splitTextToSize(`Meals: ${clean(resolvedMealPlan)}`, contentWidth - 52) : [];
  
  const resolvedCab = selectedTierObj?.cabType?.trim() || pkg.transportation;
  const hasCab = Boolean(resolvedCab && String(resolvedCab).trim() && !/none|not included|no cab|without cab/i.test(String(resolvedCab)));
  const cabText = hasCab ? `Cab: ${clean(resolvedCab)}` : '';
  const cLines = cabText ? d.splitTextToSize(cabText, contentWidth - 52) : [];
  
  // Calculate dynamic height for details card
  const detailsCardH = 40 + 18 + (hLines.length * 14.5 + 8) + (mLines.length > 0 ? (mLines.length * 14.5 + 8) : 0) + (cLines.length > 0 ? (cLines.length * 14.5 + 8) : 0) + 14;
  
  const tierRawPrice = Number(selectedTierObj?.price || 0);
  const tierDiscountedPrice = Number(selectedTierObj?.discountedPrice || 0);
  const tierHasOwnPrice = Boolean(selectedTierObj && (tierRawPrice > 0 || tierDiscountedPrice > 0));
  const isPor = selectedTierObj
    ? (selectedTierObj.priceOnRequest === true || (!tierHasOwnPrice && (pkg.priceOnRequest || (!pkg.price && !pkg.discountedPrice) || ((pkg.price || 0) <= 0 && (!pkg.discountedPrice || pkg.discountedPrice <= 0)))))
    : (pkg.priceOnRequest || (!pkg.price && !pkg.discountedPrice) || ((pkg.price || 0) <= 0 && (!pkg.discountedPrice || pkg.discountedPrice <= 0)));
  const effectivePrice = tierHasOwnPrice
    ? (tierDiscountedPrice > 0 ? tierDiscountedPrice : tierRawPrice)
    : (pkg.discountedPrice && pkg.discountedPrice > 0 ? pkg.discountedPrice : (pkg.price || 0));
  const priceDisplayStr = isPor ? 'Price on Request' : money(effectivePrice);
  const priceFontSize = isPor ? 15 : 20;

  drawCard(d, margin, y, contentWidth, detailsCardH, CREAM, GOLD, true);
  if (activeCategoryLabel) {
    const catTxt = clean(activeCategoryLabel.toUpperCase());
    d.setFont('helvetica', 'bold');
    d.setFontSize(8.5);
    const catW = Math.max(66, d.getTextWidth(catTxt) + 18);
    const catX = margin + contentWidth - catW - 16;
    d.setFillColor(253, 242, 242);
    d.setDrawColor(...GOLD);
    d.setLineWidth(0.7);
    d.roundedRect(catX, y + 18, catW, 20, 4, 4, 'FD');
    d.setTextColor(...GOLD);
    d.text(catTxt, catX + catW / 2, y + 31, { align: 'center' });
  }
  d.setFont('helvetica','bold');
  d.setFontSize(priceFontSize);
  d.setTextColor(...GOLD);
  d.text(priceDisplayStr, margin + 20, y + 34);
  d.setFont('helvetica','normal');
  d.setFontSize(11);
  d.setTextColor(...BODY);
  let nextY = y + 56;
  const pricingBullets = [hLines, ...(mLines.length > 0 ? [mLines] : []), ...(cLines.length > 0 ? [cLines] : [])];
  pricingBullets.forEach((pLines) => {
    d.setFillColor(...GOLD);
    d.circle(margin + 22, nextY - 3.5, 2.5, 'F');
    d.text(pLines, margin + 32, nextY, { lineHeightFactor: 1.32 });
    nextY += pLines.length * 14.5 + 8;
  });
  y += detailsCardH + 24;

  // Verified Accommodation
  if (activeHotels.length > 0) {
    y = drawSecHeader(d, 'Accommodation', y);
    for (const hotel of activeHotels) {
      d.setFont('helvetica','bold');
      d.setFontSize(12.5);
      const hotelCatBadge = formatHotelCategoryLabel(hotel.starRating) || activeCategoryLabel;
      const nameMaxW = hotelCatBadge ? contentWidth - 115 : contentWidth - 32;
      const nameLines = d.splitTextToSize(clean(hotel.name), nameMaxW);

      const locText = getHotelLocation(hotel, pkg);
      const stayLabel =
        hotel.assignedNights && hotel.assignedNights.length > 0
          ? formatAssignedNightsLabel(hotel.assignedNights, hotel.nights)
          : `${hotel.nights || 1} ${(hotel.nights || 1) === 1 ? 'Night' : 'Nights'}`;
      const propType =
        hotel.propertyType || detectProposalPropertyType(hotel.name, hotel.houseboatDetails);
      const hotelRoomType = clean(hotel.roomType || selectedTierObj?.roomType || '').trim();
      const hotelMealPlan = clean(deriveTourMealPlan(hotel.mealPlan, selectedTierObj?.mealPlan, pkg)).trim();
      const hotelBullets = [
        ...(hotel.alternativeHotel ? [`Alternative: ${clean(hotel.alternativeHotel)}`] : []),
        `Location & Stay: ${locText} (${stayLabel})`,
        ...(propType === 'houseboat' ? ['Property Type: Houseboat'] : []),
        ...(hotelRoomType ? [`Room Type: ${hotelRoomType}`] : []),
        ...(hotelMealPlan ? [`Meal Plan: ${hotelMealPlan}`] : []),
      ];
      if (hotel.amenities && hotel.amenities.length > 0) {
        hotelBullets.push(`Amenities: ${clean(hotel.amenities.join(', '))}`);
      }

      d.setFont('helvetica','normal');
      d.setFontSize(10.5);
      let bulletsH = 0;
      const parsedBullets: string[][] = [];
      hotelBullets.forEach(b => {
        const bLines = d.splitTextToSize(b, contentWidth - 52);
        parsedBullets.push(bLines);
        bulletsH += bLines.length * 14.5 + 8;
      });

      const hCardH = 18 + (nameLines.length * 15.5) + 10 + bulletsH + 12;
      drawCard(d, margin, y, contentWidth, hCardH, [255, 255, 255], LINE, true);

      // Category Badge Top-Right on Hotel Card
      if (hotelCatBadge) {
        const badgeTxt = clean(hotelCatBadge.toUpperCase());
        d.setFont('helvetica', 'bold');
        d.setFontSize(8);
        const badgeW = Math.max(58, d.getTextWidth(badgeTxt) + 16);
        const badgeX = margin + contentWidth - badgeW - 14;
        d.setFillColor(253, 242, 242);
        d.setDrawColor(...GOLD);
        d.setLineWidth(0.6);
        d.roundedRect(badgeX, y + 12, badgeW, 18, 4, 4, 'FD');
        d.setTextColor(...GOLD);
        d.text(badgeTxt, badgeX + badgeW / 2, y + 23.5, { align: 'center' });
      }

      // Hotel Title
      d.setFont('helvetica','bold');
      d.setFontSize(12.5);
      d.setTextColor(...INK);
      d.text(nameLines, margin + 16, y + 22);

      // Hotel Bullets
      let curHY = y + 22 + (nameLines.length * 15.5) + 8;
      d.setFont('helvetica','normal');
      d.setFontSize(10.5);
      d.setTextColor(...BODY);

      parsedBullets.forEach((bLines) => {
        d.setFillColor(...GOLD);
        d.circle(margin + 20, curHY - 3.5, 2.5, 'F');
        d.text(bLines, margin + 32, curHY, { lineHeightFactor: 1.35 });
        curHY += bLines.length * 14.5 + 8;
      });

      y += hCardH + 16;
    }
    y += 12;
  } else if (hasTierNamedHotelsFallback) {
    y = drawSecHeader(d, 'Accommodation & Stays', y);
    d.setFont('helvetica', 'bold');
    d.setFontSize(12.5);
    const tierNameLines = d.splitTextToSize(clean(selectedTierObj!.hotelNames!), contentWidth - 115);
    const tierRoomType = clean(selectedTierObj?.roomType || '').trim();
    const tierMealPlan = clean(deriveTourMealPlan(undefined, selectedTierObj?.mealPlan, pkg)).trim();
    const fallbackBullets = [
      ...(tierRoomType ? [`Room Type: ${tierRoomType}`] : []),
      ...(tierMealPlan ? [`Meal Plan: ${tierMealPlan}`] : []),
    ];
    d.setFont('helvetica', 'normal');
    d.setFontSize(10.5);
    let bulletsH = 0;
    const parsedFallbackBullets = fallbackBullets.map((b) => {
      const bLines = d.splitTextToSize(b, contentWidth - 52);
      bulletsH += bLines.length * 14.5 + 8;
      return bLines;
    });
    const hCardH = 18 + (tierNameLines.length * 15.5) + 10 + bulletsH + 12;
    drawCard(d, margin, y, contentWidth, hCardH, [255, 255, 255], LINE, true);
    if (activeCategoryLabel) {
      const badgeTxt = clean(activeCategoryLabel.toUpperCase());
      d.setFont('helvetica', 'bold');
      d.setFontSize(8);
      const badgeW = Math.max(58, d.getTextWidth(badgeTxt) + 16);
      const badgeX = margin + contentWidth - badgeW - 14;
      d.setFillColor(253, 242, 242);
      d.setDrawColor(...GOLD);
      d.setLineWidth(0.6);
      d.roundedRect(badgeX, y + 12, badgeW, 18, 4, 4, 'FD');
      d.setTextColor(...GOLD);
      d.text(badgeTxt, badgeX + badgeW / 2, y + 23.5, { align: 'center' });
    }
    d.setFont('helvetica', 'bold');
    d.setFontSize(12.5);
    d.setTextColor(...INK);
    d.text(tierNameLines, margin + 16, y + 22);
    let curHY = y + 22 + (tierNameLines.length * 15.5) + 8;
    d.setFont('helvetica', 'normal');
    d.setFontSize(10.5);
    d.setTextColor(...BODY);
    parsedFallbackBullets.forEach((bLines) => {
      d.setFillColor(...GOLD);
      d.circle(margin + 20, curHY - 3.5, 2.5, 'F');
      d.text(bLines, margin + 32, curHY, { lineHeightFactor: 1.35 });
      curHY += bLines.length * 14.5 + 8;
    });
    y += hCardH + 28;
  }

  // Key Inclusions (Stacked Vertical)
  y = drawSecHeader(d, 'Inclusions & Exclusions', y);
  drawCard(d, margin, y, contentWidth, incH, [255, 255, 255], LINE, true);
  d.setFillColor(...GOLD); // Orange brand color
  d.roundedRect(margin + 16, y + 16, 95, 22, 4, 4, 'F');
  d.setFont('helvetica','bold');
  d.setFontSize(10.5);
  d.setTextColor(255, 255, 255);
  d.text('INCLUSIONS', margin + 63.5, y + 31, { align: 'center' });
  
  d.setFont('helvetica','normal');
  d.setFontSize(11);
  d.setTextColor(...BODY);
  let curY = y + 56;
  incList.forEach((item) => {
    d.setFillColor(...GOLD);
    d.circle(margin + 22, curY - 3, 2.5, 'F');
    const lines = d.splitTextToSize(clean(item), contentWidth - 48);
    d.text(lines, margin + 34, curY, { lineHeightFactor: 1.35 });
    curY += lines.length * 14 + 10;
  });
  y += incH + 16;

  // Key Exclusions (Stacked Vertical)
  drawCard(d, margin, y, contentWidth, excH, [255, 255, 255], LINE, true);
  d.setFillColor(...GOLD); // Orange brand color
  d.roundedRect(margin + 16, y + 16, 100, 22, 4, 4, 'F');
  d.setFont('helvetica','bold');
  d.setFontSize(10.5);
  d.setTextColor(255, 255, 255);
  d.text('EXCLUSIONS', margin + 66, y + 31, { align: 'center' });
  
  d.setFont('helvetica','normal');
  d.setFontSize(11);
  d.setTextColor(...BODY);
  curY = y + 56;
  excList.forEach((item) => {
    d.setFillColor(...GOLD);
    d.circle(margin + 22, curY - 3, 2.5, 'F');
    const lines = d.splitTextToSize(clean(item), contentWidth - 48);
    d.text(lines, margin + 34, curY, { lineHeightFactor: 1.35 });
    curY += lines.length * 14 + 10;
  });
  y += excH + 24;

  // Day-by-Day Itinerary (Fully Expanded)
  if (pkg.itinerary && pkg.itinerary.length > 0) {
    y = drawSecHeader(d, 'Detailed Itinerary', y);

    for (const day of pkg.itinerary) {
      d.setFont('helvetica','bold');
      d.setFontSize(13);
      const titleLines = d.splitTextToSize(clean(day.title), contentWidth - 100);
      
      d.setFont('helvetica','normal');
      d.setFontSize(10.5);
      const locLines = d.splitTextToSize(`Location: ${clean(day.location)}`, contentWidth - 100);
      
      d.setFont('helvetica', 'normal');
      d.setFontSize(11.5);
      const descLines = d.splitTextToSize(clean(day.description || ''), contentWidth - 32);
      
      const hotelStayText = day.meals?.length ? `Meals: ${day.meals.join(', ')}` : '';
      d.setFont('helvetica','italic');
      d.setFontSize(10.5);
      const stayLines = hotelStayText ? d.splitTextToSize(hotelStayText, contentWidth - 32) : [];

      const topSectionH = Math.max(30, (titleLines.length * 14) + (locLines.length * 12) + 8);
      const dayCardH = 16 + topSectionH + 12 + (descLines.length * 16) + (stayLines.length ? stayLines.length * 14 + 8 : 0) + 16;

      drawCard(d, margin, y, contentWidth, dayCardH, [255, 255, 255], LINE, true);
      d.setFillColor(...GOLD); // Orange brand color
      d.roundedRect(margin + 16, y + 16, 60, 24, 4, 4, 'F');
      d.setFont('helvetica','bold');
      d.setFontSize(11);
      d.setTextColor(255, 255, 255);
      d.text(`DAY ${day.dayNumber}`, margin + 46, y + 32, { align: 'center' });

      d.setFont('helvetica','bold');
      d.setFontSize(13);
      d.setTextColor(...INK);
      d.text(titleLines, margin + 86, y + 28, { lineHeightFactor: 1.15 });
      
      d.setFont('helvetica','normal');
      d.setFontSize(10.5);
      d.setTextColor(...MUTED);
      d.text(locLines, margin + 86, y + 28 + (titleLines.length * 14), { lineHeightFactor: 1.15 });

      let curY = y + 16 + topSectionH + 16;
      d.setFont('helvetica','normal');
      d.setFontSize(11.5);
      d.setTextColor(...BODY);
      d.text(descLines, margin + 16, curY, { lineHeightFactor: 1.4 });
      
      curY += (descLines.length * 16) + 8;
      if (stayLines.length) {
        d.setFont('helvetica','italic');
        d.setFontSize(10.5);
        d.setTextColor(...MUTED);
        d.text(stayLines, margin + 16, curY, { lineHeightFactor: 1.3 });
      }

      y += dayCardH + 24; // Ensure clean spacing between cards
    }
  }

  // Policies & Notes
  y = drawSecHeader(d, 'Policies & Notes', y);

  const addPolicyBlock = (titleText: string, contentArray: string[], isGold = false) => {
    d.setFont('helvetica', 'normal');
    d.setFontSize(10.5);
    let contentH = 0;
    const itemLinesList: string[][] = [];
    contentArray.forEach(item => {
      const lines = d.splitTextToSize(clean(item), contentWidth - 52);
      itemLinesList.push(lines);
      contentH += lines.length * 14.5 + 10;
    });
    const boxH = 40 + contentH + 12;

    drawCard(d, margin, y, contentWidth, boxH, isGold ? CREAM : [255, 255, 255], isGold ? GOLD : LINE, true);

    // Section Title
    d.setFont('helvetica', 'bold');
    d.setFontSize(11.5);
    d.setTextColor(isGold ? GOLD[0] : INK[0], isGold ? GOLD[1] : INK[1], isGold ? GOLD[2] : INK[2]);
    d.text(clean(titleText), margin + 16, y + 24);

    // Bullet Items
    let curItemY = y + 46;
    d.setFont('helvetica', 'normal');
    d.setFontSize(10.5);
    d.setTextColor(...BODY);

    itemLinesList.forEach((lines) => {
      d.setFillColor(...GOLD);
      d.circle(margin + 20, curItemY - 3.5, 2.5, 'F');
      d.text(lines, margin + 32, curItemY, { lineHeightFactor: 1.35 });
      curItemY += lines.length * 14.5 + 10;
    });

    y += boxH + 16;
  };

  // 1. Important Traveler Notes & Guidelines
  addPolicyBlock('Important Traveler Notes & Guidelines', travelerGuidelines, true);

  // 2. Cancellation & Refund Terms
  addPolicyBlock('Cancellation & Refund Terms', cancellationPolicy, false);

  // Bottom Footer with Contact Details Only
  d.setFont('helvetica', 'bold');
  d.setFontSize(9.5);
  d.setTextColor(...INK);
  d.text('Holidays Hunt Travel and Hospitality Pvt Ltd', w / 2, totalHeight - 40, { align: 'center' });
  d.setFont('helvetica', 'normal');
  d.setFontSize(9);
  d.setTextColor(...MUTED);
  d.text(`Phone: ${clean(a.phone || '+91 94199 15255')}  |  Email: ${clean(a.email || 'holidayshunt@gmail.com')}`, w / 2, totalHeight - 26, { align: 'center' });

  const safeFilename = `HolidaysHunt_MobileBrochure_${clean(pkg.title).replace(/[^a-zA-Z0-9_-]/g, '')}.pdf`;
  d.save(safeFilename);
}

