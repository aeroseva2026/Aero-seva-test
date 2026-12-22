const $ = (id) => document.getElementById(id);
$("year").textContent = new Date().getFullYear();
$("menuToggle").addEventListener("click", () => $("mainNav").classList.toggle("open"));
document.querySelectorAll("#mainNav a").forEach(a => a.addEventListener("click", () => $("mainNav").classList.remove("open")));

const carrierLinks = {
  "DHL": awb => `https://www.dhl.com/global-en/home/tracking.html?tracking-id=${encodeURIComponent(awb)}`,
  "FedEx": awb => `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(awb)}`,
  "UPS": awb => `https://www.ups.com/track?tracknum=${encodeURIComponent(awb)}`,
  "India Post / Speed Post": () => "https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx",
  "Maahi": awb => `https://maahi.maahicourier.com/?bill_number=${encodeURIComponent(awb)}`
};
$("trackingForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const bill = $("billNumber").value.trim();
  const result = $("trackingResult");
  result.replaceChildren();
  const loading = document.createElement("p"); loading.textContent = "Checking your shipment…"; result.append(loading);
  try {
    const response = await fetch(`/.netlify/functions/track?bill=${encodeURIComponent(bill)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Tracking is temporarily unavailable.");
    if (!data.shipment) throw new Error("No shipment was found for this bill number. Please check the number or contact Aero Seva.");
    const s = data.shipment;
    result.replaceChildren();
    const card = document.createElement("div"); card.className = "result-card";
    const top = document.createElement("div"); top.className = "result-top";
    const heading = document.createElement("b"); heading.textContent = `Bill Number: ${s.bill_number}`;
    const pill = document.createElement("span"); pill.className = "status-pill"; pill.textContent = s.status || "Shipment registered";
    top.append(heading, pill); card.append(top);
    const grid = document.createElement("div"); grid.className = "result-grid";
    [["Carrier",s.carrier],["Partner Tracking Number",s.awb],["Destination",s.destination],["Last Update",s.updated_at ? new Date(s.updated_at).toLocaleString() : "—"],["Current Location",s.location],["Update",s.message]].forEach(([label,value])=>{
      const cell=document.createElement("div"), small=document.createElement("small"), strong=document.createElement("b");
      small.textContent=label; strong.textContent=value || "—"; cell.append(small,strong); grid.append(cell);
    });
    card.append(grid);
    if (s.awb && carrierLinks[s.carrier]) {
      const link=document.createElement("a"); link.className="external-track"; link.href=carrierLinks[s.carrier](s.awb); link.target="_blank"; link.rel="noopener"; link.textContent="Open partner tracking website ↗"; card.append(link);
    }
    result.append(card);
  } catch(err) {
    result.replaceChildren(); const msg=document.createElement("p"); msg.className="error-message"; msg.textContent=err.message; result.append(msg);
  }
});
