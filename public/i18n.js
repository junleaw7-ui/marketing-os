/* Dashboard language: English (default), Bahasa Melayu or Chinese.
 *
 * Only the dashboard's own words change: buttons, labels, headings and help
 * text. Drafts, brand profiles, business names and anything the owner typed
 * are never translated (the language of a draft comes from the business's
 * brand profile). It works on the page as rendered: each text node keeps its
 * English original, and an exact match in the phrase list below is swapped
 * in. Text not in the list stays in English.
 */
(function () {
  // [English, Bahasa Melayu, 中文]
  const PHRASES = [
    // Nav and Welcome
    ['Home', 'Utama', '首页'],
    ['Posts', 'Siaran', '帖子'],
    ['Insights', 'Wawasan', '洞察'],
    ['Needs you', 'Perlu tindakan anda', '需要您处理'],
    ['Nothing needs you right now.', 'Tiada apa yang perlu anda buat sekarang.', '目前没有需要您处理的事。'],
    ['Open Outbox', 'Buka Peti Keluar', '打开待发送'],
    ['See why', 'Lihat sebab', '查看原因'],
    ['Open in Canva', 'Buka dalam Canva', '在 Canva 打开'],
    ['Refresh preview', 'Muat semula pratonton', '刷新预览'],
    ['Now', 'Sekarang', '现在'],
    ['Check my numbers', 'Semak angka saya', '查看我的数据'],
    ['Understand my customers', 'Fahami pelanggan saya', '了解我的顾客'],
    ['Look at a competitor', 'Lihat pesaing', '看看竞争对手'],
    // Insights dashboards
    ['Numbers', 'Angka', '数据'],
    ['Customers', 'Pelanggan', '顾客'],
    ['Competitors', 'Pesaing', '竞争对手'],
    ['Trends', 'Trend', '潮流'],
    ['Last 7 days', '7 hari lepas', '最近 7 天'],
    ['Last 30 days', '30 hari lepas', '最近 30 天'],
    ['This month', 'Bulan ini', '本月'],
    ['Last month', 'Bulan lepas', '上个月'],
    ['This quarter', 'Suku tahun ini', '本季度'],
    ['Last quarter', 'Suku tahun lepas', '上季度'],
    ['Custom range', 'Julat sendiri', '自定义范围'],
    ['Compare with', 'Bandingkan dengan', '对比'],
    ['Previous period', 'Tempoh sebelumnya', '上一个时段'],
    ['No comparison', 'Tiada perbandingan', '不对比'],
    ['Apply', 'Guna', '应用'],
    ['Customer messages', 'Mesej pelanggan', '顾客消息'],
    ['Enquiries recorded', 'Pertanyaan direkod', '已记录的询问'],
    ['Not replied yet', 'Belum dibalas', '尚未回复'],
    ['Asked about most', 'Paling banyak ditanya', '问得最多'],
    ['Busiest channel', 'Saluran paling sibuk', '最繁忙的渠道'],
    ['Messages per day', 'Mesej sehari', '每日消息'],
    ['Customer messages per day', 'Mesej pelanggan sehari', '每日顾客消息'],
    ['What they asked about', 'Apa yang mereka tanya', '他们问了什么'],
    ['By channel', 'Mengikut saluran', '按渠道'],
    ['This range', 'Julat ini', '此范围'],
    ['Compare range', 'Julat perbandingan', '对比范围'],
    ['Most-seen posts', 'Siaran paling banyak dilihat', '浏览最多的帖子'],
    ['What this means', 'Apa maksudnya', '这代表什么'],
    ['Write the note', 'Tulis nota', '写说明'],
    ['Write it again', 'Tulis semula', '重新写'],
    ['Past reports', 'Laporan lepas', '过往报告'],
    ['Sort messages by topic', 'Susun mesej mengikut topik', '按主题整理消息'],
    ['Suggest topics', 'Cadangkan topik', '建议主题'],
    ['Type my own', 'Taip sendiri', '自己输入'],
    ['Save topics', 'Simpan topik', '保存主题'],
    ['Show its columns', 'Tunjuk lajurnya', '显示它的栏目'],
    ['Add this sheet', 'Tambah helaian ini', '添加此表格'],
    ['Write down what you saw', 'Catat apa yang anda lihat', '记下您看到的'],
    ['Save the note', 'Simpan nota', '保存记录'],
    ['Add a competitor to follow', 'Tambah pesaing untuk diikuti', '添加要关注的竞争对手'],
    ['What you saw in this range', 'Apa yang anda lihat dalam julat ini', '此范围内您看到的'],
    ['Posts you saw', 'Siaran yang anda lihat', '您看到的帖子'],
    ['Read the full check', 'Baca semakan penuh', '阅读完整评估'],
    ['Fits our brand', 'Sesuai dengan jenama kami', '符合我们的品牌'],
    ['Fits our customers', 'Sesuai dengan pelanggan kami', '符合我们的顾客'],
    ['Easy to make', 'Mudah dibuat', '容易制作'],
    ['Good timing', 'Masa yang sesuai', '时机合适'],
    ['Use it', 'Gunakan', '采用'],
    ['Maybe', 'Mungkin', '也许'],
    ['Skip', 'Langkau', '跳过'],
    ['Yes', 'Ya', '是'],
    ['Partly', 'Sebahagian', '部分'],
    ['No', 'Tidak', '否'],
    ['Is this trend for us?', 'Sesuaikah trend ini untuk kami?', '这个潮流适合我们吗？'],
    ['Read the findings', 'Baca dapatan', '阅读发现'],
    ['Show the numbers', 'Tunjuk angka', '显示数据'],
    ['Show on Insights', 'Tunjuk di Wawasan', '在洞察中显示'],
    ['Make from this draft', 'Buat daripada draf ini', '用这份草稿制作'],
    ['Make photo', 'Buat foto', '制作照片'],
    ['Make video', 'Buat video', '制作视频'],
    ['Make in Canva', 'Buat dalam Canva', '在 Canva 制作'],
    ['Change photo', 'Tukar foto', '换照片'],
    ['Results', 'Keputusan', '成效'],
    ['Add the numbers', 'Masukkan angka', '填写数据'],
    ['Change the numbers', 'Tukar angka', '修改数据'],
    ['Type them myself', 'Saya taip sendiri', '我自己填写'],
    ['Post campaigns', 'Kempen siaran', '帖子活动'],
    ['Get the latest numbers from Meta', 'Dapatkan angka terkini dari Meta', '从 Meta 获取最新数据'],
    ['No numbers yet', 'Belum ada angka', '暂无数据'],
    ['Views', 'Tontonan', '浏览量'],
    ['Likes', 'Suka', '点赞'],
    ['Comments', 'Komen', '评论'],
    ['Views per post', 'Tontonan setiap siaran', '每帖浏览量'],
    ['Posts out', 'Siaran keluar', '已发布帖子'],
    ['With numbers', 'Ada angka', '有数据'],
    ['Take the numbers off', 'Buang angka', '删除数据'],
    ['Link to the post (optional)', 'Pautan ke siaran (pilihan)', '帖子链接（可选）'],
    ['+ Add file', '+ Tambah fail', '+ 添加文件'],
    ['+ Add another file', '+ Tambah fail lain', '+ 再添加文件'],
    ['Make the picture', 'Buat gambar', '制作图片'],
    ['Poster with text (Canva)', 'Poster bertulisan (Canva)', '带文字的海报 (Canva)'],
    ['Make the poster', 'Buat poster', '制作海报'],
    ['Post on', 'Siarkan pada', '发布时间'],
    ['Check it', 'Semak', '检查'],
    ['Get the latest from Canva', 'Ambil versi terbaru dari Canva', '从 Canva 获取最新版本'],
    ['Write the prompt', 'Tulis prompt', '撰写提示词'],
    ['Your idea, in a few words', 'Idea anda, dalam beberapa perkataan', '用几个词描述您的想法'],
    ['Show what you need with a photo, screenshot, short video, PDF, Word or Excel file, then add a few words below. Files stay on this computer.',
      'Tunjukkan apa yang anda perlukan dengan foto, tangkapan skrin, video pendek, fail PDF, Word atau Excel, kemudian tambah sedikit penerangan di bawah. Fail kekal di komputer ini.',
      '用照片、截图、短视频、PDF、Word 或 Excel 文件说明您的需求，再在下面写几句。文件只保存在这台电脑上。'],
    ['Screenshots or photos of posts you liked or disliked. The assistant looks at them when it drafts your profile.',
      'Tangkapan skrin atau foto siaran yang anda suka atau tidak suka. Pembantu melihatnya semasa merangka profil anda.',
      '您喜欢或不喜欢的帖子的截图或照片。助手起草您的品牌资料时会参考它们。'],
    ['Outbox', 'Peti Keluar', '待发送'],
    ['My business', 'Perniagaan saya', '我的生意'],
    ['Business', 'Perniagaan', '生意'],
    ['More', 'Lagi', '更多'],
    ['Search tools...', 'Cari alat...', '搜索工具...'],
    ['Choose a business', 'Pilih perniagaan', '选择生意'],
    ['+ Add my business', '+ Tambah perniagaan saya', '+ 添加我的生意'],
    ['Your marketing assistant', 'Pembantu pemasaran anda', '您的营销助手'],
    ["It writes your posts, captions and customer messages in your business's own voice. You check every draft. Nothing is posted or sent until you say yes.",
      'Ia menulis siaran, kapsyen dan mesej pelanggan dalam gaya perniagaan anda sendiri. Anda semak setiap draf. Tiada apa yang disiarkan atau dihantar sehingga anda bersetuju.',
      '它用您生意自己的语气写帖子、文案和顾客信息。每份草稿都由您检查。在您同意之前，什么都不会发布或发送。'],
    ['Tell it about your business', 'Ceritakan tentang perniagaan anda', '介绍您的生意'],
    ['What you sell, who buys, how you like to sound. About 5 minutes.', 'Apa yang anda jual, siapa pembeli, gaya bahasa anda. Kira-kira 5 minit.', '您卖什么、谁来买、您喜欢的说话方式。大约 5 分钟。'],
    ['Make a post', 'Buat siaran', '制作帖子'],
    ['Pick what you want to post, answer a few questions, get a draft.', 'Pilih apa yang mahu disiarkan, jawab beberapa soalan, dapatkan draf.', '选择要发的内容，回答几个问题，得到一份草稿。'],
    ['Check, then post', 'Semak, kemudian siar', '检查，然后发布'],
    ['Edit it, add a photo, pick a time. It only goes out when you approve it.', 'Sunting, tambah gambar, pilih masa. Ia hanya keluar selepas anda luluskan.', '修改、加图片、选时间。只有您批准后才会发出。'],
    ['Set up my business', 'Sediakan perniagaan saya', '设置我的生意'],
    ['Or open your business:', 'Atau buka perniagaan anda:', '或打开您的生意：'],
    ['Or open a business', 'Atau buka perniagaan', '或打开一个生意'],
    ['Pick one to carry on where it left off.', 'Pilih satu untuk sambung dari tempat terakhir.', '选择一个，从上次停下的地方继续。'],
    ['A neighbourhood café (food and drinks)', 'Kafe kejiranan (makanan dan minuman)', '社区咖啡馆（餐饮）'],
    ['A small shop (retail)', 'Kedai kecil (runcit)', '小商店（零售）'],
    ['A small marketing agency', 'Agensi pemasaran kecil', '小型营销公司'],

    // Home
    ['What do you want to post?', 'Apa yang anda mahu siarkan?', '您想发什么？'],
    ['Pick one and answer a few questions. The assistant writes a draft in your voice. Nothing is posted until you say yes.',
      'Pilih satu dan jawab beberapa soalan. Pembantu akan menulis draf dalam gaya anda. Tiada apa yang disiarkan sehingga anda bersetuju.',
      '选一项并回答几个问题。助手会用您的语气写草稿。您同意之前不会发布任何内容。'],
    ['Promote an offer or product', 'Promosi tawaran atau produk', '推广优惠或产品'],
    ['A new set, a sale, a festive special.', 'Set baharu, jualan murah, tawaran perayaan.', '新套餐、促销、节日特惠。'],
    ['Share some news', 'Kongsi berita', '分享消息'],
    ['New hours, a closure, a new item, an event.', 'Waktu baharu, kedai tutup, item baharu, acara.', '新营业时间、休息、新品、活动。'],
    ['Make a short video', 'Buat video pendek', '制作短视频'],
    ['A short video you film on your phone.', 'Video pendek yang anda rakam dengan telefon.', '用手机拍的短视频。'],
    ['Plan my week', 'Rancang minggu saya', '规划我的一周'],
    ['A short list of posts that fits the time you have.', 'Senarai siaran ringkas ikut masa yang anda ada.', '按您的时间安排的简短帖子清单。'],
    ['Where will you post it?', 'Di mana anda akan siarkan?', '您要发在哪里？'],
    ['What are you promoting?', 'Apa yang anda promosikan?', '您要推广什么？'],
    ['Price or deal (only if you want it in the post)', 'Harga atau tawaran (hanya jika mahu dalam siaran)', '价格或优惠（只在您想写进帖子时填写）'],
    ['Dates', 'Tarikh', '日期'],
    ['Anything else customers should know?', 'Apa-apa lagi yang pelanggan perlu tahu?', '还有什么顾客需要知道的？'],
    ['What is the news?', 'Apa beritanya?', '是什么消息？'],
    ['When does it start or happen?', 'Bila ia bermula atau berlaku?', '什么时候开始或举行？'],
    ['What is the video about?', 'Video ini tentang apa?', '视频是关于什么的？'],
    ['How long?', 'Berapa lama?', '多长？'],
    ['15 seconds', '15 saat', '15 秒'],
    ['30 seconds', '30 saat', '30 秒'],
    ['60 seconds', '60 saat', '60 秒'],
    ['Anything you want said or shown?', 'Apa yang anda mahu disebut atau ditunjukkan?', '想说或展示什么？'],
    ['Only what you type here goes into the post. The assistant never makes up prices, dates or results.',
      'Hanya apa yang anda taip di sini masuk ke dalam siaran. Pembantu tidak akan mereka harga, tarikh atau keputusan.',
      '只有您在这里输入的内容会写进帖子。助手不会编造价格、日期或成果。'],
    ['Write my draft', 'Tulis draf saya', '写我的草稿'],
    ['Cancel', 'Batal', '取消'],
    ['posts this week still in progress', 'siaran minggu ini masih dalam proses', '本周仍在进行的帖子'],
    ['post this week still in progress', 'siaran minggu ini masih dalam proses', '本周仍在进行的帖子'],
    ['drafts not marked ready yet', 'draf belum ditanda sedia', '尚未标记为完成的草稿'],
    ['draft not marked ready yet', 'draf belum ditanda sedia', '尚未标记为完成的草稿'],
    ['waiting for your OK in the Outbox', 'menunggu kelulusan anda di Peti Keluar', '在待发送中等您确认'],
    ['Need something else, like an ad, a newsletter or a partner pitch?', 'Perlukan sesuatu yang lain, seperti iklan, surat berita atau cadangan kepada rakan kongsi?', '需要其他内容，比如广告、电子报或合作提案？'],
    ['All tools', 'Semua alat', '所有工具'],
    ['lists every one, and', 'menyenaraikan semuanya, dan', '列出全部工具，'],
    ['How it works', 'Cara ia berfungsi', '运作方式'],
    ['explains how they fit together.', 'menerangkan bagaimana semuanya berkait.', '说明它们如何配合。'],
    ['See full results', 'Lihat keputusan penuh', '查看完整成效'],
    ['How your ads are doing', 'Prestasi iklan anda', '您的广告表现'],

    // Posts and post cards
    ['Your posts', 'Siaran anda', '您的帖子'],
    ['New post', 'Siaran baharu', '新帖子'],
    ['Each post goes through four steps:', 'Setiap siaran melalui empat langkah:', '每个帖子有四个步骤：'],
    ['Words', 'Teks', '文字'],
    ['Picture', 'Gambar', '图片'],
    ['When', 'Bila', '时间'],
    ['Check', 'Semak', '检查'],
    ['and', 'dan', '和'],
    ['. The small grey name on each post is the tool that does that step.', '. Nama kecil berwarna kelabu pada setiap siaran ialah alat yang menjalankan langkah itu.', '。每个帖子上的灰色小字是负责该步骤的工具。'],
    ["Looking for an older draft, or one that isn't part of a post? See", 'Mencari draf lama, atau draf yang bukan sebahagian daripada siaran? Lihat', '要找旧草稿，或不属于任何帖子的草稿？查看'],
    ['all drafts', 'semua draf', '所有草稿'],
    ['This week', 'Minggu ini', '本周'],
    ['Next week', 'Minggu depan', '下周'],
    ['Posts for marketing this week', 'Siaran pemasaran minggu ini', '本周营销帖子数量'],
    ['Anything happening that week? (optional)', 'Ada apa-apa berlaku minggu itu? (pilihan)', '那一周有什么活动吗？（可选）'],
    ['Plan again', 'Rancang semula', '重新规划'],
    ['+ Add a task', '+ Tambah siaran', '+ 添加帖子'],
    ['+ Campaign', '+ Kempen', '+ 活动'],
    ['To do', 'Belum dibuat', '待办'],
    ['Drafted', 'Sudah didraf', '已起草'],
    ['Draft', 'Draf', '草稿'],
    ['Ready', 'Sedia', '完成'],
    ['Ready ✓', 'Sedia ✓', '完成 ✓'],
    ['Scheduled', 'Dijadualkan', '已排程'],
    ['Sent', 'Dihantar', '已发送'],
    ['Failed to post', 'Gagal disiarkan', '发布失败'],
    ['Waiting for your OK', 'Menunggu kelulusan anda', '等您确认'],
    ['Done', 'Selesai', '完成'],
    ['Later', 'Kemudian', '稍后'],
    ['Draft it', 'Draf sekarang', '开始起草'],
    ['Open draft', 'Buka draf', '打开草稿'],
    ['Open plan', 'Buka rancangan', '打开规划'],
    ['Plan the picture', 'Rancang gambar', '规划图片'],
    ['Make it in Photos & videos', 'Buat di Foto & video', '在照片与视频中制作'],
    ['Use my own photo', 'Guna foto saya sendiri', '用我自己的照片'],
    ['Add one anyway', 'Tambah juga', '仍然添加'],
    ['Suggest a good time', 'Cadangkan masa yang sesuai', '建议合适时间'],
    ['See time advice', 'Lihat nasihat masa', '查看时间建议'],
    ['Deeper check', 'Semakan terperinci', '深入检查'],
    ['See the deeper check', 'Lihat semakan terperinci', '查看深入检查'],
    ['Compare and check', 'Banding dan semak', '对比检查'],
    ['Not written yet.', 'Belum ditulis.', '还没写。'],
    ['No picture yet.', 'Belum ada gambar.', '还没有图片。'],
    ['Your own photo.', 'Foto anda sendiri.', '您自己的照片。'],
    ['The picture plan is written.', 'Rancangan gambar sudah ditulis.', '图片规划已写好。'],
    ['Written. Read it, change anything, then mark it ready.', 'Sudah ditulis. Baca, ubah apa-apa, kemudian tanda sedia.', '已写好。阅读、修改，然后标记为完成。'],
    ['Runs once the words are written.', 'Dijalankan selepas teks ditulis.', '文字写好后进行。'],
    ['Posted.', 'Sudah disiarkan.', '已发布。'],
    ['Waiting for your OK.', 'Menunggu kelulusan anda.', '等您确认。'],
    ['Open the Outbox', 'Buka Peti Keluar', '打开待发送'],
    ['Change in the Outbox', 'Ubah di Peti Keluar', '在待发送中修改'],
    ['Pick the time and check what goes out.', 'Pilih masa dan semak apa yang akan keluar.', '选择时间并检查要发出的内容。'],
    ['Copy it and post it yourself, then tick the box.', 'Salin dan siarkan sendiri, kemudian tandakan kotak.', '复制后自己发布，然后打勾。'],
    ['Download the picture, post it yourself, then tick the box.', 'Muat turun gambar, siarkan sendiri, kemudian tandakan kotak.', '下载图片后自己发布，然后打勾。'],
    ['Brand check found nothing. It runs again before anything is sent.', 'Semakan jenama tidak menemui masalah. Ia dijalankan semula sebelum apa-apa dihantar.', '品牌检查没有发现问题。发送前会再检查一次。'],
    ['Compare it with your real product before using it.', 'Bandingkan dengan produk sebenar anda sebelum menggunakannya.', '使用前请与您的真实产品对比。'],
    ['Not needed for this post.', 'Tidak perlu untuk siaran ini.', '这个帖子不需要。'],
    ['You ticked it as posted.', 'Anda tandakan sudah disiarkan.', '您已标记为已发布。'],
    ['It failed to post.', 'Ia gagal disiarkan.', '发布失败了。'],
    ['See why in the Outbox', 'Lihat sebabnya di Peti Keluar', '在待发送中查看原因'],
    ['Your video is being made. It shows here when it is ready.', 'Video anda sedang dibuat. Ia akan muncul di sini apabila siap.', '您的视频正在制作，完成后会显示在这里。'],

    // Skill panel
    ['Run', 'Jalankan', '开始'],
    ['Writing...', 'Sedang menulis...', '正在写...'],
    ['What do you need?', 'Apa yang anda perlukan?', '您需要什么？'],
    ['Example:', 'Contoh:', '示例：'],
    ['Use this example', 'Guna contoh ini', '使用此示例'],
    ['+ Reference a prior draft', '+ Rujuk draf terdahulu', '+ 参考之前的草稿'],
    ['How this tool works', 'Cara alat ini berfungsi', '这个工具如何运作'],
    ['Copy', 'Salin', '复制'],
    ['Copied', 'Disalin', '已复制'],
    ['Ask for changes', 'Minta perubahan', '要求修改'],
    ['Mark ready', 'Tanda sedia', '标记为完成'],
    // Five tabs, the post card and its status ladder (5 Dec 2026)
    ['Messages', 'Mesej', '消息'],
    ['Working on', 'Sedang urus', '当前业务'],
    ['Search posts, pages and tools...', 'Cari siaran, halaman dan alat...', '搜索帖子、页面和工具...'],
    ['Use this', 'Guna ini', '就用这个'],
    ['Use the changes', 'Guna perubahan ini', '使用修改后的版本'],
    ['Use this as is', 'Guna seperti ini', '直接使用'],
    ['Write it', 'Tulis sekarang', '开始写'],
    ['Write again', 'Tulis semula', '重写'],
    ['Change the words', 'Ubah ayat', '修改文字'],
    ['The words that go out. Change anything.', 'Ayat yang akan disiarkan. Ubah apa sahaja.', '这是要发出的文字，可以随意修改。'],
    ['Writing it in your voice', 'Sedang ditulis dengan gaya anda', '正在用您的语气撰写'],
    ['Approve', 'Lulus', '批准'],
    ['Out', 'Sudah keluar', '已发出'],
    ['Waiting for your OK', 'Menunggu kelulusan anda', '等待您批准'],
    ['Why this post:', 'Kenapa siaran ini:', '为什么发这条：'],
    ['What kind of post?', 'Jenis siaran?', '哪种帖子？'],
    ['Photo post', 'Siaran gambar', '图片帖'],
    ['Short video', 'Video pendek', '短视频'],
    ['Carousel', 'Karusel', '多图帖'],
    ['WhatsApp broadcast or newsletter', 'Siaran WhatsApp atau surat berita', 'WhatsApp 群发或电子报'],
    ['Picture only, no words', 'Gambar sahaja, tiada ayat', '只有图片，没有文字'],
    ['Ad', 'Iklan', '广告'],
    ['+ Add a post', '+ Tambah siaran', '+ 添加帖子'],
    ['Add post', 'Tambah siaran', '添加帖子'],
    ['How many posts this week?', 'Berapa siaran minggu ini?', '这周发几条？'],
    ['Advice and plans', 'Nasihat dan rancangan', '建议和计划'],
    ['Picture for this post', 'Gambar untuk siaran ini', '这条帖子的图片'],
    ['Back to this post', 'Kembali ke siaran ini', '回到这条帖子'],
    ['Approve and schedule', 'Lulus dan jadualkan', '批准并排期'],
    ['Save changes', 'Simpan perubahan', '保存修改'],
    ['Schedule…', 'Jadualkan…', '排程…'],
    ['Rewrite', 'Tulis semula', '重写'],
    ['Try again', 'Cuba lagi', '再试一次'],
    ['Writing your draft', 'Sedang menulis draf anda', '正在写您的草稿'],
    ['Reading your brand profile and notes', 'Membaca profil jenama dan nota anda', '正在读取您的品牌资料和笔记'],
    ['Still writing. Longer drafts can take up to two minutes', 'Masih menulis. Draf yang panjang boleh mengambil masa sehingga dua minit', '仍在写。较长的草稿可能需要两分钟'],
    ['What should change? A few words is enough.', 'Apa yang perlu diubah? Beberapa perkataan sudah cukup.', '要改什么？几个字就够了。'],
    ['Human-led', 'Dipimpin manusia', '由人主导'],
    ['Human-assisted', 'Dibantu manusia', '人工协助'],
    ['Fully autonomous', 'Autonomi penuh', '完全自动'],

    // More and How it works
    ['Everything beyond the day-to-day posting.', 'Semua selain siaran harian.', '日常发帖以外的所有功能。'],
    ['Photos & videos', 'Foto & video', '照片与视频'],
    ['Ad results', 'Keputusan iklan', '广告成效'],
    ['All drafts', 'Semua draf', '所有草稿'],
    ['Every one of the 24 tools, grouped by what you want to do: ads, newsletters, partner pitches and more.',
      'Kesemua 23 alat, dikumpulkan ikut apa yang anda mahu buat: iklan, surat berita, cadangan rakan kongsi dan banyak lagi.',
      '全部 23 个工具，按您要做的事分组：广告、电子报、合作提案等。'],
    ['Put your real product in a new scene, or turn a photo into a short video.', 'Letakkan produk sebenar anda dalam latar baharu, atau jadikan foto sebagai video pendek.', '把您的真实产品放进新场景，或把照片变成短视频。'],
    ['How your Facebook and Instagram ads are doing, and which ones to keep.', 'Prestasi iklan Facebook dan Instagram anda, dan iklan mana yang patut diteruskan.', '您的 Facebook 和 Instagram 广告表现如何，哪些值得保留。'],
    ['Everything the assistant has written for this business.', 'Semua yang telah ditulis oleh pembantu untuk perniagaan ini.', '助手为这个生意写过的所有内容。'],
    ['How the tools fit together: the four stages and how much of each job the AI does.', 'Bagaimana alat-alat berkait: empat peringkat dan berapa banyak kerja yang dibuat oleh AI.', '工具如何配合：四个阶段，以及 AI 完成每项工作的程度。'],
    ['The four stages', 'Empat peringkat', '四个阶段'],
    ['How much of the work the AI does', 'Berapa banyak kerja yang dibuat oleh AI', 'AI 完成多少工作'],
    ['Stages and tiers', 'Peringkat dan tahap', '阶段与等级'],
    ['Map of all skills', 'Peta semua alat', '所有工具地图'],
    ['Chart by who does the work', 'Carta ikut siapa yang buat kerja', '按执行者分类的图表'],

    ['Plan my week from these results', 'Rancang minggu saya dengan keputusan ini', '用这些成效规划我的一周'],
    ['Used as written', 'Digunakan seperti ditulis', '按原文使用'],
    // Setup and profile
    ['Tell us about your business in your own words. About 5 minutes. The assistant drafts a short profile of how your business sounds, you check it, and every post is then written in that voice.',
      'Ceritakan tentang perniagaan anda dengan kata-kata sendiri. Kira-kira 5 minit. Pembantu akan mendraf profil ringkas tentang gaya perniagaan anda, anda semak, dan setiap siaran akan ditulis dalam gaya itu.',
      '用您自己的话介绍您的生意，大约 5 分钟。助手会起草一份简短的生意语气资料，您检查后，之后每个帖子都会用这个语气来写。'],
    ['Back to the start', 'Kembali ke permulaan', '返回开始'],
    ['Business name', 'Nama perniagaan', '生意名称'],
    ['Town / area', 'Bandar / kawasan', '城镇／地区'],
    ['Industry', 'Industri', '行业'],
    ['Describe your industry', 'Terangkan industri anda', '描述您的行业'],
    ['What do you sell?', 'Apa yang anda jual?', '您卖什么？'],
    ['Who are your customers?', 'Siapa pelanggan anda?', '您的顾客是谁？'],
    ['Platforms you use', 'Platform yang anda guna', '您使用的平台'],
    ['Three words for your vibe', 'Tiga perkataan untuk gaya anda', '用三个词形容您的风格'],
    ['Language', 'Bahasa', '语言'],
    ['Words or phrases to avoid (optional)', 'Perkataan atau frasa yang perlu dielakkan (pilihan)', '要避免的词语（可选）'],
    ['Things you never want said (one per line)', 'Perkara yang anda tidak mahu disebut (satu setiap baris)', '绝对不想说的话（每行一条）'],
    ['Draft my brand profile', 'Draf profil jenama saya', '起草我的品牌资料'],
    ["What you'd tell a new customer.", 'Apa yang anda akan beritahu pelanggan baharu.', '您会怎么向新顾客介绍。'],
    ['Does this sound like you?', 'Adakah ini menggambarkan anda?', '这听起来像您吗？'],
    ['Change the wording', 'Ubah ayat', '修改文字'],
    ['Sounds like me: create my business', 'Ya, ini saya: cipta perniagaan saya', '就是我：创建我的生意'],
    ['Back to my answers', 'Kembali ke jawapan saya', '返回我的回答'],
    ['How your business sounds', 'Gaya perniagaan anda', '您生意的语气'],
    ['Save profile', 'Simpan profil', '保存资料'],
    ['Undo unsaved edits', 'Batalkan suntingan yang belum disimpan', '撤销未保存的修改'],
    // Kind of business, company starts and sign-off
    ['Kind of business', 'Jenis perniagaan', '业务类型'],
    ['What kind of business is it?', 'Apakah jenis perniagaan ini?', '这是什么类型的业务？'],
    ['A shop or service', 'Kedai atau perkhidmatan', '店铺或服务'],
    ['A company selling to other businesses', 'Syarikat yang menjual kepada perniagaan lain', '面向其他企业销售的公司'],
    ['You sell to the public: customers walk in, order online or message you.', 'Anda menjual kepada orang ramai: pelanggan datang, membeli dalam talian atau menghantar mesej.', '您面向大众销售：顾客上门、网上下单或给您发消息。'],
    ['Your readers are buyers, suppliers, partners or investors.', 'Pembaca anda ialah pembeli, pembekal, rakan kongsi atau pelabur.', '您的读者是买家、供应商、合作伙伴或投资者。'],
    ['Listed on Bursa Malaysia', 'Tersenarai di Bursa Malaysia', '在马来西亚交易所上市'],
    ['Save kind of business', 'Simpan jenis perniagaan', '保存业务类型'],
    ['Sets the choices on Home and who drafts are written for. For a company, someone ticks a sign-off box before anything goes out.',
      'Menentukan pilihan di Utama dan untuk siapa draf ditulis. Bagi syarikat, seseorang menanda kotak kelulusan sebelum apa-apa dihantar.',
      '决定首页的选项以及草稿写给谁看。公司类型在发出任何内容前需有人勾选审批确认。'],
    ['What do you want to publish?', 'Apa yang anda mahu terbitkan?', '您想发布什么？'],
    ['Share company news', 'Kongsi berita syarikat', '分享公司新闻'],
    ['A new contract, a new site, an appointment, an event.', 'Kontrak baharu, tapak baharu, pelantikan, acara.', '新合约、新厂址、人事任命、活动。'],
    ['Publish a report', 'Terbitkan laporan', '发布报告'],
    ['An annual, sustainability or quarterly report is out.', 'Laporan tahunan, kelestarian atau suku tahunan sudah keluar.', '年报、可持续发展报告或季报已发布。'],
    ['Supplier or partner information', 'Maklumat pembekal atau rakan kongsi', '供应商或合作伙伴信息'],
    ['How to become a supplier, what you ask of partners.', 'Cara menjadi pembekal, apa yang anda minta daripada rakan kongsi.', '如何成为供应商，对合作伙伴的要求。'],
    ['Where will it go?', 'Di mana ia akan diterbitkan?', '发布在哪里？'],
    ['Who is it mainly for?', 'Untuk siapa terutamanya?', '主要写给谁？'],
    ['Which report?', 'Laporan yang mana?', '哪份报告？'],
    ['Where can people read it?', 'Di mana orang boleh membacanya?', '在哪里可以阅读？'],
    ['What should suppliers or partners know?', 'Apa yang pembekal atau rakan kongsi perlu tahu?', '供应商或合作伙伴需要知道什么？'],
    ['What do you ask from them?', 'Apa yang anda minta daripada mereka?', '您对他们有什么要求？'],
    ['Who should they contact?', 'Siapa yang patut mereka hubungi?', '他们应联系谁？'],
    ['Signed off by the person who approves public statements.', 'Diluluskan oleh orang yang meluluskan kenyataan awam.', '已由负责审批公开声明的人签批。'],
    ['Signed off by the person who approves public statements, and nothing price-sensitive goes out before it is announced to Bursa Malaysia.',
      'Diluluskan oleh orang yang meluluskan kenyataan awam, dan tiada maklumat sensitif harga dihantar sebelum diumumkan kepada Bursa Malaysia.',
      '已由负责审批公开声明的人签批，且任何影响股价的信息都不会在向马来西亚交易所公布前发出。'],
    // Inbox
    ['Inbox', 'Peti Masuk', '收件箱'],
    ['Loading your inbox...', 'Memuatkan peti masuk...', '正在载入收件箱...'],
    ['+ Add a message', '+ Tambah mesej', '+ 添加消息'],
    ['Paste a message you got anywhere: a WhatsApp chat, a DM, an email, notes from a call.',
      'Tampal mesej yang anda terima di mana-mana: sembang WhatsApp, DM, e-mel, nota panggilan.',
      '粘贴您在任何地方收到的消息：WhatsApp 聊天、私信、电邮或通话记录。'],
    ['From', 'Daripada', '来自'],
    ['Came in through', 'Diterima melalui', '来源渠道'],
    ['The message', 'Mesej', '消息内容'],
    ['Add and draft a reply', 'Tambah dan draf balasan', '添加并草拟回复'],
    ['Draft a reply', 'Draf balasan', '草拟回复'],
    ['Draft again', 'Draf semula', '重新草拟'],
    ['Copy reply', 'Salin balasan', '复制回复'],
    ['Mark done', 'Tanda selesai', '标记完成'],
    ['Open again', 'Buka semula', '重新打开'],
    ['Delete', 'Padam', '删除'],
    ['Reply', 'Balasan', '回复'],
    ['Reply drafted', 'Balasan didraf', '回复已草拟'],
    ['New', 'Baharu', '新'],
    ['Done', 'Selesai', '已完成'],
    ['Replied', 'Sudah dibalas', '已回复'],
    ['Urgent', 'Segera', '紧急'],
    ['Normal', 'Biasa', '一般'],
    ['Low priority', 'Keutamaan rendah', '低优先'],
    ['No open messages.', 'Tiada mesej terbuka.', '没有待处理的消息。'],
    ['Open Inbox', 'Buka Peti Masuk', '打开收件箱'],
    ['Answer a customer', 'Jawab pelanggan', '回复顾客'],
    ['Paste a message; get a reply and who should handle it.', 'Tampal mesej; dapatkan balasan dan siapa patut uruskan.', '粘贴消息，获得回复草稿以及该由谁处理。'],
    ['Handle an enquiry', 'Urus pertanyaan', '处理询问'],
    ['A buyer, supplier, investor or reporter wrote in.', 'Pembeli, pembekal, pelabur atau wartawan menghubungi.', '买家、供应商、投资者或记者来信。'],
    ['Answer a message', 'Jawab mesej', '回复消息'],
    ['A customer, buyer, supplier or reporter wrote in.', 'Pelanggan, pembeli, pembekal atau wartawan menghubungi.', '顾客、买家、供应商或记者来信。'],
    // Business library
    ['Business library', 'Pustaka perniagaan', '商家资料库'],
    ['Save library', 'Simpan pustaka', '保存资料库'],
    ['Loading your library...', 'Memuatkan pustaka anda...', '正在载入资料库...'],
    ['Facts we can say', 'Fakta yang boleh kami sebut', '可以对外说的事实'],
    ['Products and services', 'Produk dan perkhidmatan', '产品与服务'],
    ['How to reach us', 'Cara hubungi kami', '联系方式'],
    ['Standard answers', 'Jawapan biasa', '常用回答'],
    ['+ Add a fact', '+ Tambah fakta', '+ 添加事实'],
    ['+ Add a product', '+ Tambah produk', '+ 添加产品'],
    ['+ Add a contact', '+ Tambah hubungan', '+ 添加联系方式'],
    ['+ Add an answer', '+ Tambah jawapan', '+ 添加回答'],
    ['Remove', 'Buang', '删除'],
    ['Nothing here yet.', 'Belum ada apa-apa.', '这里还没有内容。'],
    ['What we can say', 'Apa yang boleh kami sebut', '可以说的内容'],
    ['Where it comes from', 'Sumbernya', '来源'],
    ['Name', 'Nama', '名称'],
    ['Who or what it is for', 'Untuk siapa atau apa', '适用对象'],
    ['Price', 'Harga', '价格'],
    ['Link', 'Pautan', '链接'],
    ['For', 'Untuk', '用途'],
    ['Number, email or link', 'Nombor, e-mel atau pautan', '电话、电邮或链接'],
    ['When someone asks', 'Bila orang bertanya', '当有人问'],
    ['We answer', 'Kami jawab', '我们回答'],
    ['Things that are true and fine to say in public, in your own words. Say where each one comes from, so you can check it later.',
      'Perkara yang benar dan boleh disebut secara terbuka, dalam kata-kata anda sendiri. Nyatakan sumber setiap satu supaya mudah disemak kemudian.',
      '真实且可以公开说的事，用您自己的话写。注明每条的来源，方便日后核对。'],
    ['Drafts use these prices and links exactly as typed. A price in a post that is not here gets a warning before it goes out.',
      'Draf menggunakan harga dan pautan ini tepat seperti ditaip. Harga dalam siaran yang tiada di sini akan diberi amaran sebelum dihantar.',
      '草稿会照原样使用这些价格和链接。帖子里出现不在这里的价格，发出前会有提醒。'],
    ['Where people should go: ordering, salon or trade enquiries, suppliers, investors, media.',
      'Ke mana orang patut pergi: pesanan, pertanyaan salun atau perdagangan, pembekal, pelabur, media.',
      '大家该找哪里：下单、沙龙或批发询问、供应商、投资者、媒体。'],
    ['How you answer questions people often ask. Replies to customers start from these.',
      'Cara anda menjawab soalan yang kerap ditanya. Balasan kepada pelanggan bermula daripada ini.',
      '您如何回答常见问题。给顾客的回复会以此为基础。'],
    ['Fill in what\'s missing', 'Isi apa yang tiada', '补上缺少的内容'],
    ['Fill in', 'Isi', '填入'],
    ['Save to library', 'Simpan ke pustaka', '存入资料库'],
    ['The draft left these blank instead of guessing. Type the answer to put it in the draft. Keep Save to library ticked so new drafts already know it.',
      'Draf membiarkan ini kosong dan tidak meneka. Taip jawapan untuk memasukkannya ke dalam draf. Biarkan Simpan ke pustaka ditanda supaya draf baharu sudah tahu.',
      '草稿没有乱猜，而是留空了这些。输入答案即可填进草稿。保持勾选“存入资料库”，以后的草稿就会知道。'],
    ['Brand profile', 'Profil jenama', '品牌资料'],
    ['Connected apps', 'Aplikasi bersambung', '已连接应用'],
    ['Settings', 'Tetapan', '设置'],
    ['+ Add a business', '+ Tambah perniagaan', '+ 添加生意'],
  ];

  const DICT = { ms: {}, zh: {} };
  PHRASES.forEach(([en, ms, zh]) => { DICT.ms[en] = ms; DICT.zh[en] = zh; });

  const LANGS = { en: 'English', ms: 'Bahasa Melayu', zh: '中文' };
  let lang = 'en';
  try { lang = localStorage.getItem('uiLang') || 'en'; } catch (e) { /* storage blocked */ }
  if (!LANGS[lang]) lang = 'en';

  // Never translated: drafts, brand profiles, typed text, code.
  const SKIP = '[data-no-i18n], .brand-card, .output-text, .output-area textarea, pre, textarea, script, style, code';
  const ATTRS = ['placeholder', 'aria-label', 'title'];
  const ORIG = new WeakMap(); // text node -> its English text
  const SET = new WeakMap(); // text node -> what this file last wrote
  const ATTR_STATE = new WeakMap(); // element -> { attr: { orig, set } }

  function tr(en) {
    const d = DICT[lang];
    return d && Object.prototype.hasOwnProperty.call(d, en) ? d[en] : en;
  }

  function doText(node) {
    const p = node.parentElement;
    if (!p || p.closest(SKIP)) return;
    // An option without a value is submitted by its label: leave it as is.
    if (p.tagName === 'OPTION' && !p.hasAttribute('value')) return;
    let orig = ORIG.get(node);
    if (orig === undefined || node.nodeValue !== SET.get(node)) { orig = node.nodeValue; ORIG.set(node, orig); }
    const key = orig.trim();
    if (!key) return;
    const out = lang === 'en' ? orig : orig.replace(key, tr(key));
    if (node.nodeValue !== out) node.nodeValue = out;
    SET.set(node, out);
  }

  function doAttrs(el) {
    if (el.closest('[data-no-i18n], .brand-card')) return;
    let st = ATTR_STATE.get(el);
    if (!st) { st = {}; ATTR_STATE.set(el, st); }
    ATTRS.forEach((a) => {
      if (!el.hasAttribute(a)) return;
      const cur = el.getAttribute(a);
      if (!st[a] || cur !== st[a].set) st[a] = { orig: cur, set: cur };
      const out = lang === 'en' ? st[a].orig : tr(st[a].orig.trim());
      if (cur !== out) el.setAttribute(a, out);
      st[a].set = out;
    });
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === Node.TEXT_NODE) { doText(root); return; }
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    if (ATTRS.some((a) => root.hasAttribute(a))) doAttrs(root);
    root.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(',')).forEach(doAttrs);
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = tw.nextNode())) doText(n);
  }

  function setLang(next) {
    if (!LANGS[next]) return;
    lang = next;
    try { localStorage.setItem('uiLang', lang); } catch (e) { /* storage blocked */ }
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
    walk(document.body);
    // Tab widths change with the words, so the nav highlight is re-placed.
    window.dispatchEvent(new Event('resize'));
  }

  function addPicker() {
    const anchor = document.querySelector('.business-switch:not(.lang-switch)');
    if (!anchor || document.getElementById('lang-select')) return;
    const label = document.createElement('label');
    label.className = 'business-switch lang-switch';
    label.setAttribute('data-no-i18n', '');
    label.title = 'Language / Bahasa / 语言';
    label.innerHTML = `<span class="visually-hidden">Language</span><select id="lang-select" aria-label="Language / Bahasa / 语言">${Object.entries(LANGS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>`;
    anchor.after(label);
    const sel = label.querySelector('select');
    sel.value = lang;
    sel.addEventListener('change', () => setLang(sel.value));
  }

  document.addEventListener('DOMContentLoaded', () => {
    addPicker();
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
    walk(document.body);
    new MutationObserver((muts) => {
      muts.forEach((m) => {
        if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doAttrs(m.target);
        else m.addedNodes.forEach(walk);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  });

  window.I18N = { tr: (en) => tr(en), lang: () => lang, setLang };
}());
