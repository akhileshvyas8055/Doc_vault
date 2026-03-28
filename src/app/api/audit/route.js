import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/auth';
import { getAuditLogs } from '@/lib/audit';

export async function GET(request) {
  try {
    const user = authenticateRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const filters = {
      userId: user.role === 'admin' ? searchParams.get('userId') : user.id,
      action: searchParams.get('action'),
      resourceType: searchParams.get('resourceType'),
      startDate: searchParams.get('startDate'),
      endDate: searchParams.get('endDate'),
      limit: parseInt(searchParams.get('limit') || '100')
    };

    // Remove null/undefined filters
    Object.keys(filters).forEach(key => {
      if (filters[key] === null || filters[key] === undefined) delete filters[key];
    });

    // Admin can see all logs, regular users only their own
    if (user.role !== 'admin') {
      filters.userId = user.id;
    }

    const logs = await getAuditLogs(filters);

    return NextResponse.json({ logs });
  } catch (error) {
    console.error('Audit logs error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
