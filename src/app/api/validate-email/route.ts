import { NextResponse } from 'next/server';
import dns from 'dns';
import dnsPromises from 'dns/promises';

// Use Google Public DNS to avoid local ECONNREFUSED errors on some networks
dns.setServers(['8.8.8.8', '8.8.4.4']);

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Valid email string is required.' }, { status: 400 });
    }

    // Basic regex check before DNS lookup
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({ valid: false, message: 'Invalid email format.' });
    }

    const domain = email.split('@')[1];

    try {
      const mxRecords = await dnsPromises.resolveMx(domain);
      
      if (mxRecords && mxRecords.length > 0) {
        return NextResponse.json({ valid: true, message: 'Domain is valid and can receive emails.' });
      } else {
        return NextResponse.json({ valid: false, message: 'Domain has no mail exchange (MX) records.' });
      }
    } catch (dnsError: any) {
      // ENOTFOUND or ENODATA means the domain definitively does not exist or lacks MX records
      if (dnsError.code === 'ENOTFOUND' || dnsError.code === 'ENODATA') {
        return NextResponse.json({ valid: false, message: 'Domain does not exist or cannot receive emails.' });
      }
      
      // If the DNS query failed due to timeout or other network issues (e.g. ECONNREFUSED, ETIMEOUT), 
      // we fail open (allow it) so we don't accidentally block valid signups when the DNS server is acting up.
      console.warn(`DNS lookup failed for ${domain} with code ${dnsError.code}, failing open.`);
      return NextResponse.json({ valid: true, message: 'Domain validation bypassed due to network error.' });
    }
  } catch (error: any) {
    console.error("Email Validation Error:", error);
    return NextResponse.json({ error: 'Internal server error during validation.' }, { status: 500 });
  }
}
