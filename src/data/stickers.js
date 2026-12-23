// 24 枚表情贴纸索引（Calm Space 云朵角色适配版，来源：calm-space-emotion-assets/assets/adapted/）
// 编号与名称按工程包 README 表格
export const STICKERS = [
  { id: 'emotion_01', index: 1, file: '01-happy-flower.png', label: '开心·花朵' },
  { id: 'emotion_02', index: 2, file: '02-thumbs-up.png', label: '点赞' },
  { id: 'emotion_03', index: 3, file: '03-surprised.png', label: '惊讶' },
  { id: 'emotion_04', index: 4, file: '04-sad.png', label: '难过·流泪' },
  { id: 'emotion_05', index: 5, file: '05-laughing.png', label: '大笑' },
  { id: 'emotion_06', index: 6, file: '06-calm-prayer.png', label: '平静·双手合十' },
  { id: 'emotion_07', index: 7, file: '07-love.png', label: '爱心' },
  { id: 'emotion_08', index: 8, file: '08-cool.png', label: '酷·墨镜' },
  { id: 'emotion_09', index: 9, file: '09-party.png', label: '派对·喇叭' },
  { id: 'emotion_10', index: 10, file: '10-heart-happy.png', label: '开心·爱心' },
  { id: 'emotion_11', index: 11, file: '11-smile.png', label: '微笑' },
  { id: 'emotion_12', index: 12, file: '12-angry.png', label: '生气' },
  { id: 'emotion_13', index: 13, file: '13-shocked.png', label: '惊讶·星形装饰' },
  { id: 'emotion_14', index: 14, file: '14-sneeze.png', label: '难过·叹气' },
  { id: 'emotion_15', index: 15, file: '15-sick.png', label: '生病·体温计' },
  { id: 'emotion_16', index: 16, file: '16-laughing-tears.png', label: '大笑·流泪' },
  { id: 'emotion_17', index: 17, file: '17-frustrated.png', label: '烦躁' },
  { id: 'emotion_18', index: 18, file: '18-dizzy.png', label: '头晕' },
  { id: 'emotion_19', index: 19, file: '19-thinking.png', label: '思考' },
  { id: 'emotion_20', index: 20, file: '20-confused.png', label: '困惑' },
  { id: 'emotion_21', index: 21, file: '21-gasp.png', label: '震惊·捂嘴' },
  { id: 'emotion_22', index: 22, file: '22-shush.png', label: '嘘' },
  { id: 'emotion_23', index: 23, file: '23-sleepy.png', label: '困倦' },
  { id: 'emotion_24', index: 24, file: '24-playful.png', label: '调皮·吐舌' },
];
export const stickerFile = id => (STICKERS.find(s => s.id === id) || {}).file || null;
