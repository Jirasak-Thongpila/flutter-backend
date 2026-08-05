import { NextResponse } from 'next/server';

export async function GET() {
  const categories = {
    income: [
      { id: 'salary', name: 'เงินเดือน', icon: 'payments' },
      { id: 'business', name: 'ธุรกิจส่วนตัว', icon: 'storefront' },
      { id: 'investment', name: 'การลงทุน', icon: 'trending_up' },
      { id: 'freelance', name: 'งานฟรีแลนซ์', icon: 'work' },
      { id: 'gift', name: 'ของขวัญ / โบนัส', icon: 'card_giftcard' },
      { id: 'other_income', name: 'รายรับอื่นๆ', icon: 'add_circle' },
    ],
    expense: [
      { id: 'food', name: 'อาหารและเครื่องดื่ม', icon: 'restaurant' },
      { id: 'transport', name: 'การเดินทาง / น้ำมัน', icon: 'directions_car' },
      { id: 'shopping', name: 'ช้อปปิ้ง', icon: 'shopping_bag' },
      { id: 'bills', name: 'ค่าน้ำ/ค่าไฟ/เน็ต', icon: 'receipt_long' },
      { id: 'housing', name: 'ค่าบ้าน / ค่าเช่า', icon: 'home' },
      { id: 'entertainment', name: 'ความบันเทิง', icon: 'movie' },
      { id: 'health', name: 'สุขภาพ / ยา', icon: 'medical_services' },
      { id: 'education', name: 'การศึกษา', icon: 'school' },
      { id: 'other_expense', name: 'รายจ่ายอื่นๆ', icon: 'remove_circle' },
    ],
  };

  return NextResponse.json(categories, { status: 200 });
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
