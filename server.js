// server.js - DONGOK TikTok Downloader V7.0
// DENGAN GREENLOCK SSL OTOMATIS!

const express = require('express');
const axios = require('axios');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

// ============================================
// KONFIGURASI GREENLOCK (SSL OTOMATIS)
// ============================================
// GANTI dengan domain dan email TUAN!
const DOMAIN = 'dongok-downloader.onrender.com'; // <-- GANTI dengan domain Tuan (contoh: dongok.webhostmost.com)
const EMAIL = 'vinxzzroxy@gmail.com'; // <-- GANTI dengan email Tuan
const USE_GREENLOCK = false; // Set false kalau coba di localhost

// ============================================
// MIDDLEWARE
// ============================================
const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, './')));

// Logger
app.use((req, res, next) => {
    const timestamp = new Date().toLocaleTimeString('id-ID', { hour12: false });
    console.log(`[${timestamp}] ${req.method} ${req.url}`);
    next();
});

// ============================================
// FUNGSI CEK VIDEO ASLI
// ============================================
async function isVideo(url) {
    try {
        const response = await axios({
            method: 'HEAD',
            url: url,
            headers: { 'User-Agent': 'Mozilla/5.0' },
            timeout: 5000
        });
        
        const contentType = response.headers['content-type'] || '';
        return contentType.includes('video/');
    } catch {
        return false;
    }
}

// ============================================
// API 1: TikWM (PALING STABIL)
// ============================================
async function downloadFromTikWM(videoUrl, mediaType = 'video') {
    try {
        console.log(`🔄 TikWM API - Mencari ${mediaType}...`);
        
        const response = await axios.post('https://tikwm.com/api/', {
            url: videoUrl,
            hd: 1,
            watermark: 0
        }, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            },
            timeout: 15000
        });

        if (response.data && response.data.code === 0) {
            const data = response.data.data;
            
            // ===== VIDEO =====
            if (mediaType === 'video') {
                // Coba video HD dulu
                if (data.hdplay) {
                    let videoUrl;
                    if (data.hdplay.startsWith('http')) {
                        videoUrl = data.hdplay;
                    } else {
                        videoUrl = 'https://tikwm.com' + data.hdplay;
                    }
                    
                    console.log(`✅ Video HD: ${videoUrl.substring(0, 50)}...`);
                    return {
                        success: true,
                        data: {
                            downloadUrl: videoUrl,
                            thumbnail: data.cover,
                            title: data.title || 'TikTok Video',
                            author: data.author?.nickname || 'Unknown',
                            type: 'video'
                        }
                    };
                }
                
                // Video biasa
                if (data.play) {
                    let videoUrl;
                    if (data.play.startsWith('http')) {
                        videoUrl = data.play;
                    } else {
                        videoUrl = 'https://tikwm.com' + data.play;
                    }
                    
                    return {
                        success: true,
                        data: {
                            downloadUrl: videoUrl,
                            thumbnail: data.cover,
                            title: data.title || 'TikTok Video',
                            author: data.author?.nickname || 'Unknown',
                            type: 'video'
                        }
                    };
                }
                
                // Kalau cuma ada audio
                if (data.music) {
                    let audioUrl;
                    if (data.music.startsWith('http')) {
                        audioUrl = data.music;
                    } else {
                        audioUrl = 'https://tikwm.com' + data.music;
                    }
                    
                    return {
                        success: false,
                        error: 'Video tidak tersedia (hanya audio)',
                        suggestAudio: true,
                        audioUrl: audioUrl
                    };
                }
            }
            
            // ===== AUDIO =====
            else if (mediaType === 'audio' && data.music) {
                let audioUrl;
                if (data.music.startsWith('http')) {
                    audioUrl = data.music;
                } else {
                    audioUrl = 'https://tikwm.com' + data.music;
                }
                
                return {
                    success: true,
                    data: {
                        downloadUrl: audioUrl,
                        thumbnail: data.cover,
                        title: data.title || 'TikTok Audio',
                        author: data.author?.nickname || 'Unknown',
                        type: 'audio'
                    }
                };
            }
        }
        
        return { success: false, error: 'TikWM gagal' };
        
    } catch (error) {
        console.log('⚠️ TikWM error:', error.message);
        return { success: false, error: error.message };
    }
}

// ============================================
// API 2: SaveFrom (CADANGAN 1)
// ============================================
async function downloadFromSaveFrom(videoUrl, mediaType = 'video') {
    try {
        console.log(`🔄 SaveFrom API - Mencoba...`);
        
        let videoId = '';
        const match = videoUrl.match(/video\/(\d+)/);
        if (match) videoId = match[1];
        else return { success: false, error: 'Tidak bisa ekstrak ID' };

        const response = await axios.get(`https://ss.youtube.com/api/convert`, {
            params: {
                url: videoUrl,
                format: 'mp4'
            },
            headers: {
                'User-Agent': 'Mozilla/5.0',
                'Referer': 'https://savefrom.net/'
            },
            timeout: 10000
        });

        if (response.data && response.data.url) {
            return {
                success: true,
                data: {
                    downloadUrl: response.data.url,
                    thumbnail: null,
                    title: 'TikTok Video',
                    author: 'Unknown',
                    type: 'video'
                }
            };
        }
        
        return { success: false, error: 'SaveFrom gagal' };
        
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// ============================================
// API 3: TikMate New (CADANGAN 2)
// ============================================
async function downloadFromTikMateNew(videoUrl, mediaType = 'video') {
    try {
        console.log(`🔄 TikMate New API - Mencoba...`);
        
        const response = await axios.get('https://api.tikmate.cc/api', {
            params: { url: videoUrl },
            headers: {
                'User-Agent': 'Mozilla/5.0',
                'Origin': 'https://tikmate.cc'
            },
            timeout: 10000
        });

        if (response.data && response.data.video_url) {
            return {
                success: true,
                data: {
                    downloadUrl: response.data.video_url,
                    thumbnail: response.data.thumbnail,
                    title: response.data.title || 'TikTok Video',
                    author: response.data.author || 'Unknown',
                    type: 'video'
                }
            };
        }
        
        return { success: false, error: 'TikMate New gagal' };
        
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// ============================================
// API 4: Snaptik (CADANGAN TERAKHIR)
// ============================================
async function downloadFromSnaptik(videoUrl, mediaType = 'video') {
    try {
        console.log(`🔄 Snaptik API - Mencoba...`);
        
        const tokenRes = await axios.get('https://snaptik.app/ID1');
        const tokenMatch = tokenRes.data.match(/name="token" value="([^"]+)"/);
        if (!tokenMatch) return { success: false, error: 'Gagal dapat token' };
        
        const token = tokenMatch[1];
        
        const response = await axios.post('https://snaptik.app/action-2025.php', 
            new URLSearchParams({ url: videoUrl, token: token }),
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'User-Agent': 'Mozilla/5.0',
                    'Referer': 'https://snaptik.app/ID1'
                },
                timeout: 10000
            }
        );

        if (response.data && response.data.video) {
            return {
                success: true,
                data: {
                    downloadUrl: response.data.video,
                    thumbnail: null,
                    title: 'TikTok Video',
                    author: 'Unknown',
                    type: 'video'
                }
            };
        }
        
        return { success: false, error: 'Snaptik gagal' };
        
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// ============================================
// ENDPOINT DOWNLOAD UTAMA
// ============================================
app.post('/api/download', async (req, res) => {
    const { url, mediaType = 'video' } = req.body;
    
    if (!url || !url.includes('tiktok.com')) {
        return res.status(400).json({ 
            success: false, 
            error: 'URL TikTok diperlukan' 
        });
    }

    console.log(`\n🎯 REQUEST: ${mediaType.toUpperCase()} dari ${url}`);

    let result = await downloadFromTikWM(url, mediaType);
    
    if (!result.success) {
        console.log('⚠️ TikWM gagal, coba SaveFrom...');
        result = await downloadFromSaveFrom(url, mediaType);
    }
    
    if (!result.success) {
        console.log('⚠️ SaveFrom gagal, coba TikMate New...');
        result = await downloadFromTikMateNew(url, mediaType);
    }
    
    if (!result.success) {
        console.log('⚠️ TikMate New gagal, coba Snaptik...');
        result = await downloadFromSnaptik(url, mediaType);
    }

    if (!result.success) {
        return res.status(500).json({ 
            success: false, 
            error: 'Maaf, semua API gagal. Coba URL lain atau nanti lagi.',
            suggestAudio: result.suggestAudio || false
        });
    }

    if (mediaType === 'video' && result.data.downloadUrl) {
        const isVideoFile = await isVideo(result.data.downloadUrl);
        if (!isVideoFile) {
            return res.json({
                success: false,
                error: 'URL mengarah ke audio, bukan video',
                suggestAudio: true
            });
        }
    }

    res.json(result);
});

// ============================================
// ENDPOINT PROXY DOWNLOAD
// ============================================
app.get('/api/proxy-download', async (req, res) => {
    const { url, type = 'video' } = req.query;
    
    if (!url) {
        return res.status(400).send('URL diperlukan');
    }

    try {
        console.log(`📥 Download: ${url.substring(0, 50)}...`);

        const response = await axios({
            method: 'GET',
            url: url,
            responseType: 'stream',
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            },
            timeout: 30000
        });

        const filename = type === 'video' ? 'tiktok-video.mp4' : 'tiktok-audio.mp3';
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Type', response.headers['content-type'] || 'video/mp4');
        
        response.data.pipe(res);

    } catch (error) {
        console.error('❌ Download error:', error.message);
        res.status(500).send(`Gagal: ${error.message}`);
    }
});

// ============================================
// ENDPOINT INFO
// ============================================
app.post('/api/info', async (req, res) => {
    const { url } = req.body;
    
    const result = await downloadFromTikWM(url, 'video');
    
    if (result.success) {
        res.json({
            success: true,
            title: result.data.title,
            author: result.data.author,
            thumbnail: result.data.thumbnail
        });
    } else {
        res.json({
            success: false,
            error: result.error
        });
    }
});

// ============================================
// HEALTH CHECK
// ============================================
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'healthy',
        version: 'DONGOK V7.0 - GREENLOCK READY',
        timestamp: new Date().toISOString()
    });
});

// ============================================
// JALANKAN SERVER (DENGAN GREENLOCK ATAU TANPA)
// ============================================
if (USE_GREENLOCK && DOMAIN !== 'domain-anda.com' && EMAIL !== 'email-anda@gmail.com') {
    // ========== MODE HTTPS DENGAN GREENLOCK ==========
    console.log('🔐 Mengaktifkan Greenlock SSL...');
    
    const greenlock = require('greenlock-express');
    
    greenlock.init({
        packageRoot: __dirname,
        configDir: './greenlock.d',
        maintainerEmail: EMAIL,
        cluster: false
    }).serve({
        app: app,
        servername: DOMAIN
    });
    
    console.log(`✅ HTTPS aktif! https://${DOMAIN}`);
    
} else {
    // ========== MODE HTTP BIASA (untuk localhost) ==========
    app.listen(PORT, '0.0.0.0', () => {
        console.log('\n' + '='.repeat(60));
        console.log('🔥 DONGOK TIKTOK DOWNLOADER V7.0 🔥');
        console.log('='.repeat(60));
        console.log('✅ 100% GRATIS - TANPA RAPIDAPI');
        console.log('✅ 4 API cadangan (TikWM, SaveFrom, TikMate, Snaptik)');
        console.log('✅ Auto fallback jika satu API mati');
        console.log('✅ Greenlock SSL siap diaktifkan');
        console.log('='.repeat(60));
        console.log(`🚀 Server: http://localhost:${PORT}`);
        console.log('='.repeat(60) + '\n');
        
        if (DOMAIN === 'domain-anda.com' || EMAIL === 'email-anda@gmail.com') {
            console.log('⚠️ PERINGATAN: Domain/email belum diisi!');
            console.log('📝 Edit DOMAIN dan EMAIL di bagian atas server.js');
            console.log('🔐 Greenlock akan aktif setelah diisi dengan benar\n');
        }
    });
}
