export type LocaleCode =
  | 'en'
  | 'es'
  | 'de'
  | 'fr'
  | 'ja'
  | 'pt_BR'
  | 'zh_CN'
  | 'ko'
  | 'it'
  | 'ru'
  | 'zh_TW'
  | 'hi'
  | 'ar'
  | 'id'
  | 'vi';

export const SUPPORTED_LOCALES: readonly LocaleCode[] = [
  'en',
  'es',
  'de',
  'fr',
  'ja',
  'pt_BR',
  'zh_CN',
  'ko',
  'it',
  'ru',
  'zh_TW',
  'hi',
  'ar',
  'id',
  'vi',
] as const;

export interface LocaleOption {
  code: LocaleCode;
  label: string;
}

const LOCALE_LABELS: Record<LocaleCode, string> = {
  en: 'English',
  es: 'Español',
  de: 'Deutsch',
  fr: 'Français',
  ja: '日本語',
  pt_BR: 'Português (Brasil)',
  zh_CN: '简体中文',
  ko: '한국어',
  it: 'Italiano',
  ru: 'Русский',
  zh_TW: '繁體中文',
  hi: 'हिन्दी',
  ar: 'العربية',
  id: 'Bahasa Indonesia',
  vi: 'Tiếng Việt',
};

export interface TranslationDictionary {
  appTitle: string;
  presetLabel: string;
  presetEcommerce: string;
  presetJobs: string;
  presetLeads: string;
  presetCustom: string;
  languageLabel: string;
  extractButton: string;
  extractingStatus: string;
  copyTsvButton: string;
  downloadCsvButton: string;
  copiedStatus: string;
  successStatus: string;
  emptyState: string;
  errorPrefix: string;
  restrictedPageError: string;
  noReadableTextError: string;
}

export type TranslationKey = keyof TranslationDictionary;

export const TRANSLATIONS: Record<LocaleCode, TranslationDictionary> = {
  en: {
    appTitle: 'AI Web-to-Sheet',
    presetLabel: 'Extraction Preset',
    presetEcommerce: 'E-commerce Products',
    presetJobs: 'Job Listings',
    presetLeads: 'Business Leads',
    presetCustom: 'Custom Table',
    languageLabel: 'Language',
    extractButton: 'Extract Data',
    extractingStatus: 'Extracting structured data...',
    copyTsvButton: 'Copy TSV',
    downloadCsvButton: 'Download CSV',
    copiedStatus: 'Copied to clipboard!',
    successStatus: 'Extraction complete!',
    emptyState: 'Select a preset and click Extract Data to preview results.',
    errorPrefix: 'Error:',
    restrictedPageError: 'This page cannot be extracted.',
    noReadableTextError: 'No readable text found on this page.',
  },
  es: {
    appTitle: 'AI Web-to-Sheet',
    presetLabel: 'Preajuste de extracción',
    presetEcommerce: 'Productos de comercio electrónico',
    presetJobs: 'Ofertas de empleo',
    presetLeads: 'Contactos comerciales',
    presetCustom: 'Tabla personalizada',
    languageLabel: 'Idioma',
    extractButton: 'Extraer datos',
    extractingStatus: 'Extrayendo datos estructurados...',
    copyTsvButton: 'Copiar TSV',
    downloadCsvButton: 'Descargar CSV',
    copiedStatus: '¡Copiado al portapapeles!',
    successStatus: '¡Extracción completada!',
    emptyState: 'Selecciona un preajuste y haz clic en Extraer datos.',
    errorPrefix: 'Error:',
    restrictedPageError: 'No se puede extraer esta página.',
    noReadableTextError: 'No se encontró texto legible en esta página.',
  },
  de: {
    appTitle: 'AI Web-to-Sheet',
    presetLabel: 'Extraktions-Vorlage',
    presetEcommerce: 'E-Commerce-Produkte',
    presetJobs: 'Stellenangebote',
    presetLeads: 'Geschäftskontakte',
    presetCustom: 'Benutzerdefinierte Tabelle',
    languageLabel: 'Sprache',
    extractButton: 'Daten extrahieren',
    extractingStatus: 'Strukturierte Daten werden extrahiert...',
    copyTsvButton: 'TSV kopieren',
    downloadCsvButton: 'CSV herunterladen',
    copiedStatus: 'In die Zwischenablage kopiert!',
    successStatus: 'Extraktion abgeschlossen!',
    emptyState: 'Vorlage wählen und auf Daten extrahieren klicken.',
    errorPrefix: 'Fehler:',
    restrictedPageError: 'Diese Seite kann nicht extrahiert werden.',
    noReadableTextError: 'Auf dieser Seite wurde kein lesbarer Text gefunden.',
  },
  fr: {
    appTitle: 'AI Web-to-Sheet',
    presetLabel: "Modèle d'extraction",
    presetEcommerce: 'Produits e-commerce',
    presetJobs: "Offres d'emploi",
    presetLeads: 'Prospects commerciaux',
    presetCustom: 'Tableau personnalisé',
    languageLabel: 'Langue',
    extractButton: 'Extraire les données',
    extractingStatus: 'Extraction des données structurées...',
    copyTsvButton: 'Copier TSV',
    downloadCsvButton: 'Télécharger CSV',
    copiedStatus: 'Copié dans le presse-papiers !',
    successStatus: 'Extraction terminée !',
    emptyState: 'Sélectionnez un modèle et cliquez sur Extraire les données.',
    errorPrefix: 'Erreur :',
    restrictedPageError: 'Cette page ne peut pas être extraite.',
    noReadableTextError: 'Aucun texte lisible trouvé sur cette page.',
  },
  ja: {
    appTitle: 'AI Web-to-Sheet',
    presetLabel: '抽出プリセット',
    presetEcommerce: 'EC商品データ',
    presetJobs: '求人情報',
    presetLeads: '営業リード',
    presetCustom: 'カスタムテーブル',
    languageLabel: '言語',
    extractButton: 'データを抽出',
    extractingStatus: '構造化データを抽出中...',
    copyTsvButton: 'TSVをコピー',
    downloadCsvButton: 'CSVをダウンロード',
    copiedStatus: 'クリップボードにコピーしました！',
    successStatus: '抽出が完了しました！',
    emptyState: 'プリセットを選択して「データを抽出」をクリックしてください。',
    errorPrefix: 'エラー:',
    restrictedPageError: 'このページは抽出できません。',
    noReadableTextError: 'このページに読み取り可能なテキストが見つかりません。',
  },
  pt_BR: {
    appTitle: 'AI Web-to-Sheet',
    presetLabel: 'Predefinição de extração',
    presetEcommerce: 'Produtos de E-commerce',
    presetJobs: 'Vagas de emprego',
    presetLeads: 'Leads comerciais',
    presetCustom: 'Tabela personalizada',
    languageLabel: 'Idioma',
    extractButton: 'Extrair dados',
    extractingStatus: 'Extraindo dados estruturados...',
    copyTsvButton: 'Copiar TSV',
    downloadCsvButton: 'Baixar CSV',
    copiedStatus: 'Copiado para a área de transferência!',
    successStatus: 'Extração concluída!',
    emptyState: 'Selecione uma predefinição e clique em Extrair dados.',
    errorPrefix: 'Erro:',
    restrictedPageError: 'Esta página não pode ser extraída.',
    noReadableTextError: 'Nenhum texto legível encontrado nesta página.',
  },
  zh_CN: {
    appTitle: 'AI Web-to-Sheet',
    presetLabel: '提取预设',
    presetEcommerce: '电商商品',
    presetJobs: '招聘信息',
    presetLeads: '商业线索',
    presetCustom: '自定义表格',
    languageLabel: '语言',
    extractButton: '提取数据',
    extractingStatus: '正在提取结构化数据...',
    copyTsvButton: '复制 TSV',
    downloadCsvButton: '下载 CSV',
    copiedStatus: '已复制到剪贴板！',
    successStatus: '提取完成！',
    emptyState: '选择预设并点击“提取数据”以预览结果。',
    errorPrefix: '错误：',
    restrictedPageError: '无法提取此页面。',
    noReadableTextError: '此页面未找到可读文本。',
  },
  ko: {
    appTitle: 'AI Web-to-Sheet',
    presetLabel: '추출 프리셋',
    presetEcommerce: '이커머스 상품',
    presetJobs: '채용 공고',
    presetLeads: '비즈니스 리드',
    presetCustom: '사용자 지정 표',
    languageLabel: '언어',
    extractButton: '데이터 추출',
    extractingStatus: '구조화된 데이터를 추출하는 중...',
    copyTsvButton: 'TSV 복사',
    downloadCsvButton: 'CSV 다운로드',
    copiedStatus: '클립보드에 복사되었습니다!',
    successStatus: '추출이 완료되었습니다!',
    emptyState: '프리셋을 선택하고 데이터 추출을 클릭하세요.',
    errorPrefix: '오류:',
    restrictedPageError: '이 페이지는 추출할 수 없습니다.',
    noReadableTextError: '이 페이지에서 읽을 수 있는 텍스트를 찾을 수 없습니다.',
  },
  it: {
    appTitle: 'AI Web-to-Sheet',
    presetLabel: 'Preset di estrazione',
    presetEcommerce: 'Prodotti e-commerce',
    presetJobs: 'Offerte di lavoro',
    presetLeads: 'Contatti aziendali',
    presetCustom: 'Tabella personalizzata',
    languageLabel: 'Lingua',
    extractButton: 'Estrai dati',
    extractingStatus: 'Estrazione dei dati strutturati...',
    copyTsvButton: 'Copia TSV',
    downloadCsvButton: 'Scarica CSV',
    copiedStatus: 'Copiato negli appunti!',
    successStatus: 'Estrazione completata!',
    emptyState: 'Seleziona un preset e clicca su Estrai dati.',
    errorPrefix: 'Errore:',
    restrictedPageError: 'Impossibile estrarre questa pagina.',
    noReadableTextError: 'Nessun testo leggibile trovato in questa pagina.',
  },
  ru: {
    appTitle: 'AI Web-to-Sheet',
    presetLabel: 'Шаблон извлечения',
    presetEcommerce: 'Товары',
    presetJobs: 'Вакансии',
    presetLeads: 'Бизнес-лиды',
    presetCustom: 'Своя таблица',
    languageLabel: 'Язык',
    extractButton: 'Извлечь данные',
    extractingStatus: 'Извлечение структурированных данных...',
    copyTsvButton: 'Копировать TSV',
    downloadCsvButton: 'Скачать CSV',
    copiedStatus: 'Скопировано в буфер обмена!',
    successStatus: 'Извлечение завершено!',
    emptyState: 'Выберите шаблон и нажмите «Извлечь данные».',
    errorPrefix: 'Ошибка:',
    restrictedPageError: 'Эту страницу нельзя извлечь.',
    noReadableTextError: 'На этой странице не найден читаемый текст.',
  },
  zh_TW: {
    appTitle: 'AI Web-to-Sheet',
    presetLabel: '擷取預設',
    presetEcommerce: '電商商品',
    presetJobs: '職缺資訊',
    presetLeads: '商業潛在客戶',
    presetCustom: '自訂表格',
    languageLabel: '語言',
    extractButton: '擷取資料',
    extractingStatus: '正在擷取結構化資料...',
    copyTsvButton: '複製 TSV',
    downloadCsvButton: '下載 CSV',
    copiedStatus: '已複製到剪貼簿！',
    successStatus: '擷取完成！',
    emptyState: '選擇預設並點擊「擷取資料」以預覽結果。',
    errorPrefix: '錯誤：',
    restrictedPageError: '無法擷取此頁面。',
    noReadableTextError: '此頁面找不到可讀取的文字。',
  },
  hi: {
    appTitle: 'AI Web-to-Sheet',
    presetLabel: 'एक्सट्रैक्शन प्रीसेट',
    presetEcommerce: 'ई-कॉमर्स उत्पाद',
    presetJobs: 'नौकरी के अवसर',
    presetLeads: 'बिज़नेस लीड्स',
    presetCustom: 'कस्टम तालिका',
    languageLabel: 'भाषा',
    extractButton: 'डेटा निकालें',
    extractingStatus: 'संरचित डेटा निकाला जा रहा है...',
    copyTsvButton: 'TSV कॉपी करें',
    downloadCsvButton: 'CSV डाउनलोड करें',
    copiedStatus: 'क्लिपबोर्ड पर कॉपी किया गया!',
    successStatus: 'निष्कर्षण पूरा हुआ!',
    emptyState: 'प्रीसेट चुनें और परिणाम देखने के लिए डेटा निकालें पर क्लिक करें।',
    errorPrefix: 'त्रुटि:',
    restrictedPageError: 'इस पेज से डेटा नहीं निकाला जा सकता।',
    noReadableTextError: 'इस पेज पर पढ़ने योग्य टेक्स्ट नहीं मिला।',
  },
  ar: {
    appTitle: 'AI Web-to-Sheet',
    presetLabel: 'إعداد الاستخراج',
    presetEcommerce: 'منتجات التجارة الإلكترونية',
    presetJobs: 'وظائف شاغرة',
    presetLeads: 'عملاء محتملون',
    presetCustom: 'جدول مخصص',
    languageLabel: 'اللغة',
    extractButton: 'استخراج البيانات',
    extractingStatus: 'جارٍ استخراج البيانات المنظمة...',
    copyTsvButton: 'نسخ TSV',
    downloadCsvButton: 'تنزيل CSV',
    copiedStatus: 'تم النسخ إلى الحافظة!',
    successStatus: 'اكتمل الاستخراج!',
    emptyState: 'اختر إعدادًا واضغط على استخراج البيانات للمعاينة.',
    errorPrefix: 'خطأ:',
    restrictedPageError: 'لا يمكن استخراج هذه الصفحة.',
    noReadableTextError: 'لم يتم العثور على نص قابل للقراءة في هذه الصفحة.',
  },
  id: {
    appTitle: 'AI Web-to-Sheet',
    presetLabel: 'Preset Ekstraksi',
    presetEcommerce: 'Produk E-commerce',
    presetJobs: 'Lowongan Kerja',
    presetLeads: 'Prospek Bisnis',
    presetCustom: 'Tabel Kustom',
    languageLabel: 'Bahasa',
    extractButton: 'Ekstrak Data',
    extractingStatus: 'Mengekstrak data terstruktur...',
    copyTsvButton: 'Salin TSV',
    downloadCsvButton: 'Unduh CSV',
    copiedStatus: 'Disalin ke papan klip!',
    successStatus: 'Ekstraksi selesai!',
    emptyState: 'Pilih preset dan klik Ekstrak Data untuk melihat pratinjau.',
    errorPrefix: 'Kesalahan:',
    restrictedPageError: 'Halaman ini tidak dapat diekstrak.',
    noReadableTextError: 'Tidak ada teks yang dapat dibaca di halaman ini.',
  },
  vi: {
    appTitle: 'AI Web-to-Sheet',
    presetLabel: 'Mẫu trích xuất',
    presetEcommerce: 'Sản phẩm thương mại điện tử',
    presetJobs: 'Tin tuyển dụng',
    presetLeads: 'Khách hàng tiềm năng',
    presetCustom: 'Bảng tùy chỉnh',
    languageLabel: 'Ngôn ngữ',
    extractButton: 'Trích xuất dữ liệu',
    extractingStatus: 'Đang trích xuất dữ liệu có cấu trúc...',
    copyTsvButton: 'Sao chép TSV',
    downloadCsvButton: 'Tải xuống CSV',
    copiedStatus: 'Đã sao chép vào bộ nhớ tạm!',
    successStatus: 'Trích xuất hoàn tất!',
    emptyState: 'Chọn mẫu và nhấn Trích xuất dữ liệu để xem trước kết quả.',
    errorPrefix: 'Lỗi:',
    restrictedPageError: 'Không thể trích xuất trang này.',
    noReadableTextError: 'Không tìm thấy văn bản có thể đọc trên trang này.',
  },
};

/**
 * Translate a UI key for the given locale, falling back to English.
 */
export function t(locale: LocaleCode, key: TranslationKey): string {
  return TRANSLATIONS[locale]?.[key] ?? TRANSLATIONS.en[key];
}

/**
 * Return all supported locales with their display labels.
 */
export function getSupportedLocales(): LocaleOption[] {
  return SUPPORTED_LOCALES.map((code) => ({
    code,
    label: LOCALE_LABELS[code],
  }));
}
