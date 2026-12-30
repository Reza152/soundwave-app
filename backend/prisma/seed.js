require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();
async function main() {
  const password = await bcrypt.hash('SoundwaveDemo123!', 12);
  await prisma.user.upsert({ where: { email: 'admin@soundwave.local' }, update: {}, create: { name: 'Soundwave Admin', email: 'admin@soundwave.local', password, role: 'ADMIN' } });
  const samples = [
    { name: 'Aurora Lane', genre: 'Indie Pop', songs: ['Golden Hour', 'Paper Skies'] },
    { name: 'Midnight Theory', genre: 'Electronic', songs: ['Neon Dreams', 'Afterglow'] },
    { name: 'The Sunday Club', genre: 'Alternative', songs: ['Slow Motion', 'City Lights'] }
  ];
  for (const sample of samples) {
    const artist = await prisma.artist.upsert({ where: { name: sample.name }, update: {}, create: { name: sample.name } });
    let album = await prisma.album.findFirst({ where: { title: `${sample.name} Sessions`, artistId: artist.id } });
    if (!album) album = await prisma.album.create({ data: { title: `${sample.name} Sessions`, artistId: artist.id, releaseYear: 2026 } });
    for (const title of sample.songs) await prisma.song.upsert({ where: { id: `${artist.id}-${title.toLowerCase().replaceAll(' ', '-')}` }, update: {}, create: { id: `${artist.id}-${title.toLowerCase().replaceAll(' ', '-')}`, title, artistId: artist.id, albumId: album.id, genre: sample.genre, duration: 0 } });
  }
  console.log('Seed completed. Demo admin: admin@soundwave.local / SoundwaveDemo123!');
}
main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
