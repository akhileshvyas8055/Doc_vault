import { NextResponse } from 'next/server';
import { queryOne, query } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { generateToken } from '@/lib/auth';
import { logAudit } from '@/lib/audit';

const AVATAR_COLORS = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#3b82f6'];

export async function POST(request) {
  try {
    const { username, email, password } = await request.json();

    if (!username || !email || !password) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }

    // Check existing user
    const existing = await queryOne('SELECT id FROM users WHERE email = $1 OR username = $2', [email, username]);
    if (existing) {
      return NextResponse.json({ error: 'User with this email or username already exists' }, { status: 409 });
    }

    const id = uuid();
    const hash = bcrypt.hashSync(password, 10);
    const avatarColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

    await query(
      `INSERT INTO users (id, username, email, password_hash, role, avatar_color)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, username, email, hash, 'user', avatarColor]
    );

    const user = { id, username, email, role: 'user', avatar_color: avatarColor };
    const token = generateToken(user);
    await logAudit(id, 'REGISTER', 'user', id, username, 'New user registered');

    return NextResponse.json({ token, user }, { status: 201 });
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
