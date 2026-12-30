const router = require('express').Router();
const prisma = require('../db');
const { auth, admin } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const uploadDir = path.resolve(process.env.UPLOAD_DIR || 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const storage = multer.diskStorage({ destination: uploadDir, filename: (_req, file, cb) => cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${path.extname(file.originalname).toLowerCase()}`) });
const upload = multer({ storage, limits: { fileSize: 25 * 1024 * 1024 }, fileFilter: (_req, file, cb) => cb(null, ['audio/mpeg','audio/mp3','audio/wav','audio/ogg','audio/mp4'].includes(file.mimetype)) });
const songInclude = { artist: true, album: true };
router.get('/songs', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const songs = await prisma.song.findMany({ where: q ? { OR: [{ title: { contains: q, mode: 'insensitive' } }, { artist: { name: { contains: q, mode: 'insensitive' } } }, { genre: { contains: q, mode: 'insensitive' } }] } : {}, include: songInclude, orderBy: { createdAt: 'desc' }, take: 100 });
    res.json({ songs });
  } catch (e) { next(e); }
});
router.get('/artists', async (_req, res, next) => { try { res.json({ artists: await prisma.artist.findMany({ include: { _count: { select: { songs: true } } }, orderBy: { name: 'asc' } }) }); } catch (e) { next(e); } });
router.get('/albums', async (_req, res, next) => { try { res.json({ albums: await prisma.album.findMany({ include: { artist: true, _count: { select: { songs: true } } }, orderBy: { createdAt: 'desc' } }) }); } catch (e) { next(e); } });
router.post('/songs/:id/play', async (req, res, next) => { try { const song = await prisma.song.update({ where: { id: req.params.id }, data: { plays: { increment: 1 } } }); res.json({ plays: song.plays }); } catch (e) { next(e); } });
router.get('/favorites', auth(), async (req, res, next) => { try { const favorites = await prisma.favorite.findMany({ where: { userId: req.user.id }, include: { song: { include: songInclude } }, orderBy: { createdAt: 'desc' } }); res.json({ songs: favorites.map(f => f.song) }); } catch (e) { next(e); } });
router.post('/favorites/:songId', auth(), async (req, res, next) => { try { await prisma.favorite.upsert({ where: { userId_songId: { userId: req.user.id, songId: req.params.songId } }, create: { userId: req.user.id, songId: req.params.songId }, update: {} }); res.status(201).json({ message: 'Added to favorites' }); } catch (e) { next(e); } });
router.delete('/favorites/:songId', auth(), async (req, res, next) => { try { await prisma.favorite.deleteMany({ where: { userId: req.user.id, songId: req.params.songId } }); res.json({ message: 'Removed from favorites' }); } catch (e) { next(e); } });
router.get('/playlists', auth(), async (req, res, next) => { try { const playlists = await prisma.playlist.findMany({ where: { userId: req.user.id }, include: { songs: { include: { song: { include: songInclude } } } }, orderBy: { createdAt: 'desc' } }); res.json({ playlists }); } catch (e) { next(e); } });
router.post('/playlists', auth(), async (req, res, next) => { try { const name = String(req.body.name || '').trim(); if (!name) return res.status(400).json({ message: 'Playlist name is required' }); const playlist = await prisma.playlist.create({ data: { name, userId: req.user.id } }); res.status(201).json({ playlist }); } catch (e) { next(e); } });
router.post('/playlists/:id/songs/:songId', auth(), async (req, res, next) => { try { const p = await prisma.playlist.findFirst({ where: { id: req.params.id, userId: req.user.id } }); if (!p) return res.status(404).json({ message: 'Playlist not found' }); await prisma.playlistSong.upsert({ where: { playlistId_songId: { playlistId: p.id, songId: req.params.songId } }, create: { playlistId: p.id, songId: req.params.songId }, update: {} }); res.status(201).json({ message: 'Song added to playlist' }); } catch (e) { next(e); } });
router.delete('/playlists/:id', auth(), async (req, res, next) => { try { const result = await prisma.playlist.deleteMany({ where: { id: req.params.id, userId: req.user.id } }); if (!result.count) return res.status(404).json({ message: 'Playlist not found' }); res.json({ message: 'Playlist deleted' }); } catch (e) { next(e); } });
router.post('/admin/songs', auth(), admin, upload.single('audio'), async (req, res, next) => {
  try {
    const { title, artistName, albumTitle, genre, coverUrl } = req.body;
    if (!title?.trim() || !artistName?.trim()) return res.status(400).json({ message: 'Title and artist are required' });
    const artist = await prisma.artist.upsert({ where: { name: artistName.trim() }, create: { name: artistName.trim() }, update: {} });
    let album = null;
    if (albumTitle?.trim()) album = await prisma.album.create({ data: { title: albumTitle.trim(), artistId: artist.id, coverUrl: coverUrl || null } });
    const song = await prisma.song.create({ data: { title: title.trim(), artistId: artist.id, albumId: album?.id, genre: genre || null, coverUrl: coverUrl || null, audioUrl: req.file ? `/uploads/${req.file.filename}` : null }, include: songInclude });
    res.status(201).json({ song });
  } catch (e) { next(e); }
});
module.exports = router;
