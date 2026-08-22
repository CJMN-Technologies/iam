import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://kthioobzfyepokrrykem.supabase.co';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt0aGlvb2J6ZnllcG9rcnJ5a2VtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDAxNjg5MzcsImV4cCI6MjA1NTc0NDkzN30.Cq5mB8m_L0X13d395a1U8iY8K5m7T2Y9L0x2V4A6B8';

const supabase = createClient(supabaseUrl, supabaseKey);

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const yearParam = searchParams.get('year') || '2026';
    const year = parseInt(yearParam, 10);

    if (isNaN(year) || year < 2000 || year > 2099) {
      return NextResponse.json({ success: false, error: 'Invalid year specified' }, { status: 400 });
    }

    const tableName = `ridership_${year}`;

    // Query date column to check which months have records
    const { data, error } = await supabase
      .schema('AFCS')
      .from(tableName)
      .select('date')
      .limit(10000);

    if (error) {
      // Table may not exist yet if year hasn't been ingested
      return NextResponse.json({
        success: true,
        year,
        tableExists: false,
        ingestedMonths: [],
        totalRecords: 0,
        coveragePercentage: 0
      });
    }

    const monthCounts: Record<number, number> = {};
    if (data) {
      data.forEach((row: { date?: string }) => {
        if (row.date) {
          const d = new Date(row.date);
          const m = d.getMonth() + 1; // 1 to 12
          monthCounts[m] = (monthCounts[m] || 0) + 1;
        }
      });
    }

    const ingestedMonths = Object.keys(monthCounts).map(Number).sort((a, b) => a - b);
    const totalRecords = data ? data.length : 0;
    const coveragePercentage = Math.round((ingestedMonths.length / 12) * 100);

    return NextResponse.json({
      success: true,
      year,
      tableExists: true,
      ingestedMonths,
      monthCounts,
      totalRecords,
      coveragePercentage
    });
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message || 'Failed to fetch AFCS coverage'
    }, { status: 500 });
  }
}
