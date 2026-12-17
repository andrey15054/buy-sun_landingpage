import { maxLength } from './anketaLimits'
import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import PhotoField from './PhotoField'
import { processPhoto, defaultFocus } from './photoUtils'
import { loadPdfFonts } from './pdfFonts'
import { buildAnketaPdf } from './anketaPdf'
import { CYRILLIC, CYRILLIC_ALL, translateAnswers } from './anketaLatin'
import { PHOTO_FIELDS, loadDraft, saveDraftAnswers, saveDraftPhoto, clearDraft } from './anketaDraft'
import { sendLead, blobToDataUrl, honeypotProps, whatsappLink } from './api'
import { CONTACTS } from './contacts'
import './ResumeModal.css'
import { POSITIONS, positionRu, positionEn } from './positions'

const emptyForm = {
  firstName: '',
  lastName: '',
  phone: '',
  email: '',
  city: '',
  age: '',
  birthDate: '',
  maritalStatus: '',
  citizenship: '',
  gender: '',
  height: '',
  weight: '',
  russian: '',
  english: '',
  turkish: '',
  additionalLanguage: '',
  additionalLanguageLevel: '',
  institution: '',
  specialty: '',
  studyStart: '',
  studyEnd: '',
  manager: '',
  alreadyRegistered: false,
  company1: '',
  country1: '',
  position1: '',
  workStart1: '',
  workEnd1: '',
  company2: '',
  country2: '',
  position2: '',
  workStart2: '',
  workEnd2: '',
  company3: '',
  country3: '',
  position3: '',
  workStart3: '',
  workEnd3: '',
  isStudent: '',
  desiredPosition: '',
  readyToWorkPermanently: false,
  startMonth: '',
  startDay: '',
  endMonth: '',
  endDay: '',
  hobbies: '',
  courses: '',
  selfiePhoto: null,
  fullBodyPhoto: null,
  additionalPhoto1: null,
  additionalPhoto2: null,
  additionalPhoto3: null,
  instagram: '',
  source: ''
}

const PHOTO_SAVE_DELAY_MS = 500


function ResumeModal({ isOpen, onClose }) {
  const [currentStep, setCurrentStep] = useState(1)
  const [language, setLanguage] = useState('ru')
  const [pdfUrl, setPdfUrl] = useState(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [photoStatus, setPhotoStatus] = useState({})
  const [hasDraft, setHasDraft] = useState(false)
  const [consent, setConsent] = useState(false)
  const [sendStatus, setSendStatus] = useState('idle') // idle | sending | sent | error
  // Link to the sent anketa (its PDF on buysun.kz) for Direct and WhatsApp
  const [shareLink, setShareLink] = useState('')
  const [copied, setCopied] = useState(false)
  const [sendError, setSendError] = useState('')
  const pdfBlobRef = useRef(null)
  const honeypotRef = useRef('')
  const photoJobs = useRef({})
  const formRef = useRef(null)
  const draftLoaded = useRef(false)
  const savedPhotos = useRef({})

  const [formData, setFormData] = useState(emptyForm)

  const translations = {
    ru: {
      title: 'ЗАПОЛНИТЬ АНКЕТУ',
      subtitle: 'ОТКРЫТ НАБОР НА СЕЗОН 2027!',
      step1Title: 'Заполните анкету',
      step1Desc: 'Введите данные без ошибок',
      step2Title: 'Отправьте анкету',
      step2Desc: 'Нажмите «Отправить резюме»',
      step3Title: 'Откроется WhatsApp',
      step3Desc: 'Отправьте нам готовое сообщение',
      step4Title: 'Ждите звонка',
      step4Desc: 'Менеджер свяжется с вами',
      allFieldsRequired: 'Все поля обязательны',
      tipsTitle: 'Перед тем как начать',
      tips: [
        ['Без ошибок', 'Данные — как в паспорте. Нажимая «Отправить резюме», вы подтверждаете, что всё верно.'],
        ['Латиницей', 'Анкету читает работодатель в Турции: пишите по-английски или латиницей (Almaty, Kazakhstan). Если ответа нет, поставьте «-».'],
        ['Опыт работы', 'Минимум 2 места работы, лучше 3. Подработка, практика и сезонная работа тоже подходят.'],
        ['5 фото', 'Портрет для главной (официальный), фото в полный рост и ещё 3 хороших фото. Подготовьте их заранее.'],
        ['Отправка', 'После «Отправить резюме» не закрывайте страницу, пока не появится «Анкета отправлена!». Потом отправьте нам сообщение в WhatsApp.'],
      ],
      startForm: 'Начать заполнение',
      downloadPdf: 'Скачать PDF',
      sendWhatsApp: 'Отправить в WhatsApp',
      generating: 'Генерация PDF...',
      back: 'Назад',
      submit: 'Отправить резюме',
      pdfError: 'Не удалось создать PDF. Попробуйте ещё раз.',
      photoProcessing: 'Обрабатываем фото...',
      photoDrag: 'Перетащите фото, чтобы лицо было в круге',
      format: 'Не удалось открыть этот файл. Выберите фото в формате JPG или PNG.',
      heic: 'Не удалось обработать фото HEIC. Сохраните его как JPG и загрузите снова.',
      tooLarge: 'Фото слишком большое. Выберите файл поменьше.',
      latinOnly: 'Пишите английскими буквами: переключите клавиатуру на английский (EN). Можно латиницей — мы переведём на английский сами.',
      draftRestored: 'Мы восстановили ваши ответы с прошлого раза.',
      draftNote: 'Ответы сохраняются на этом устройстве: можно закрыть окно и вернуться позже.',
      startOver: 'Начать заново',
      startOverConfirm: 'Удалить все ответы и фото и начать заново?',
      continueForm: 'Продолжить заполнение',
      editForm: 'Исправить анкету',
      newForm: 'Заполнить новую анкету',
      consent: 'Я согласен(на) на обработку моих персональных данных, включая фото, для подбора работы',
      sendingTitle: 'Отправляем анкету...',
      sendingDesc: 'Это займёт несколько секунд. Не закрывайте окно.',
      sentTitle: 'Анкета отправлена!',
      sentDesc: 'Анкета и фото уже у менеджера. Отправьте нам сообщение в WhatsApp — если он не открылся сам, нажмите кнопку ниже.',
      errorTitle: 'Анкета готова, но не отправилась',
      errorDesc: 'Нажмите «Отправить ещё раз». Если не получается, скачайте PDF и отправьте его нам в WhatsApp.',
      retry: 'Отправить ещё раз',
      linkTitle: 'Ссылка на вашу анкету',
      linkHint: 'Её можно отправить в Instagram Direct или в любой мессенджер.',
      copyLink: 'Скопировать',
      copied: 'Скопировано',
      shareLink: 'Поделиться',
      waLink: 'Анкета'
    },
    en: {
      title: 'FILL OUT THE FORM',
      subtitle: 'RECRUITMENT FOR SEASON 2027 IS OPEN!',
      step1Title: 'Fill out the form',
      step1Desc: 'Enter data without errors',
      step2Title: 'Submit the form',
      step2Desc: 'Click «Submit Resume»',
      step3Title: 'WhatsApp opens',
      step3Desc: 'Send us the ready message',
      step4Title: 'Wait for a call',
      step4Desc: 'A manager will contact you',
      allFieldsRequired: 'All fields are required',
      tipsTitle: 'Before you start',
      tips: [
        ['No mistakes', 'Data as in your passport. By clicking «Submit Resume» you confirm it is correct.'],
        ['In English', 'The employer in Türkiye reads the form: write in English or Latin letters. If there is no answer, put «-».'],
        ['Work experience', 'At least 2 places of work, better 3. Part-time, internships and seasonal jobs count.'],
        ['5 photos', 'A formal portrait, a full-length photo and 3 more good photos. Get them ready in advance.'],
        ['Sending', 'After «Submit Resume» keep the page open until «Your form has been sent!» appears. Then send us the WhatsApp message.'],
      ],
      startForm: 'Start filling',
      downloadPdf: 'Download PDF',
      sendWhatsApp: 'Send to WhatsApp',
      generating: 'Generating PDF...',
      back: 'Back',
      submit: 'Submit Resume',
      pdfError: 'Could not create the PDF. Please try again.',
      photoProcessing: 'Processing photo...',
      photoDrag: 'Drag the photo to place your face in the circle',
      format: 'Could not open this file. Please choose a JPG or PNG photo.',
      heic: 'Could not process this HEIC photo. Save it as JPG and upload it again.',
      tooLarge: 'This photo is too large. Please choose a smaller file.',
      latinOnly: 'Please use English letters: switch your keyboard to English (EN). Latin letters are fine, we will translate into English ourselves.',
      draftRestored: 'We restored your answers from last time.',
      draftNote: 'Your answers are saved on this device: you can close the window and come back later.',
      startOver: 'Start over',
      startOverConfirm: 'Delete all answers and photos and start over?',
      continueForm: 'Continue filling',
      editForm: 'Edit the form',
      newForm: 'Fill out a new form',
      consent: 'I agree to the processing of my personal data, including photos, for job placement',
      sendingTitle: 'Sending your form...',
      sendingDesc: 'This takes a few seconds. Please do not close the window.',
      sentTitle: 'Your form has been sent!',
      sentDesc: 'A manager already has your form and photos. Send us the message on WhatsApp — if it did not open by itself, click the button below.',
      errorTitle: 'Your form is ready but was not sent',
      errorDesc: 'Click «Send again». If it does not work, download the PDF and send it to us on WhatsApp.',
      retry: 'Send again',
      linkTitle: 'Link to your form',
      linkHint: 'You can send it in Instagram Direct or any messenger.',
      copyLink: 'Copy',
      copied: 'Copied',
      shareLink: 'Share',
      waLink: 'Form'
    }
  }

  const t = translations[language]

  // Restore the draft once, filling only fields the person has not touched yet
  useEffect(() => {
    let cancelled = false
    loadDraft(emptyForm).then((draft) => {
      if (cancelled) return
      if (draft) {
        setFormData((prev) => {
          const merged = { ...prev }
          for (const [key, value] of Object.entries(draft)) {
            if (prev[key] === emptyForm[key]) merged[key] = value
          }
          return merged
        })
        setHasDraft(true)
      }
      for (const name of PHOTO_FIELDS) savedPhotos.current[name] = draft?.[name] ?? null
      draftLoaded.current = true
    })
    return () => { cancelled = true }
  }, [])

  // Answers are saved on every change; photos (large, and the round one changes
  // while it is dragged) are saved once the person stops for a moment
  useEffect(() => {
    if (!draftLoaded.current) return
    saveDraftAnswers(formData, emptyForm)
    const timer = setTimeout(() => {
      for (const name of PHOTO_FIELDS) {
        if (formData[name] !== savedPhotos.current[name]) {
          savedPhotos.current[name] = formData[name]
          saveDraftPhoto(name, formData[name])
        }
      }
    }, PHOTO_SAVE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [formData])

  // Download the PDF fonts and code while the person is filling in the form
  useEffect(() => {
    if (!isOpen) return
    loadPdfFonts().catch(() => { /* retried when the PDF is created */ })
    import('jspdf').catch(() => { /* retried when the PDF is created */ })
  }, [isOpen])

  const startOver = () => {
    if (!window.confirm(t.startOverConfirm)) return
    // Photos still being processed are ignored: their job numbers move on
    // (a reset to 0 would let an old photo match a new one's number again)
    for (const name of Object.keys(photoJobs.current)) photoJobs.current[name] += 1
    savedPhotos.current = {}
    setFormData(emptyForm)
    setPhotoStatus({})
    setPdfUrl(null)
    setSendStatus('idle')
    setConsent(false)
    setHasDraft(false)
    clearDraft()
    setCurrentStep(1)
  }

  // Russian (Cyrillic) letters never get into the anketa: the employer in
  // Turkey reads it. They are dropped as typed, and the candidate sees why.
  const [latinHint, setLatinHint] = useState(false)
  const latinTimer = useRef(null)
  const showLatinHint = () => {
    setLatinHint(true)
    clearTimeout(latinTimer.current)
    latinTimer.current = setTimeout(() => setLatinHint(false), 5000)
  }

  const handleChange = (e) => {
    const { name, type, checked } = e.target
    let { value } = e.target
    e.target.setCustomValidity?.('')
    if (type !== 'checkbox' && typeof value === 'string' && CYRILLIC.test(value)) {
      value = value.replace(CYRILLIC_ALL, '')
      showLatinHint()
    }
    if (type === 'checkbox') {
      setFormData({
        ...formData,
        [name]: checked
      })
    } else {
      setFormData({
        ...formData,
        [name]: value
      })
    }
  }

  const handlePhotoChange = async (e) => {
    const input = e.target
    const { name, files } = input
    const file = files[0]
    // Cancelling the file dialog keeps the photo that was already chosen
    if (!file) return

    const job = (photoJobs.current[name] || 0) + 1
    photoJobs.current[name] = job
    const isLatest = () => photoJobs.current[name] === job
    setPhotoStatus((prev) => ({ ...prev, [name]: { busy: true } }))

    try {
      const photo = await processPhoto(file)
      if (!isLatest()) return
      if (name === 'selfiePhoto') photo.focus = defaultFocus(photo.width, photo.height)
      setFormData((prev) => ({ ...prev, [name]: photo }))
      setPhotoStatus((prev) => ({ ...prev, [name]: {} }))
    } catch (err) {
      if (!isLatest()) return
      console.error('Could not process photo:', err)
      input.value = ''
      setFormData((prev) => ({ ...prev, [name]: null }))
      setPhotoStatus((prev) => ({ ...prev, [name]: { error: err.code || 'format' } }))
    }
  }

  const handleSelfieFocusChange = (focus) => {
    setFormData((prev) => ({ ...prev, selfiePhoto: { ...prev.selfiePhoto, focus } }))
  }

  const isPhotoBusy = Object.values(photoStatus).some((status) => status.busy)
  const photoFieldState = (name) => ({ photo: formData[name], ...photoStatus[name] })

  const generatePDF = async () => {
    setIsGenerating(true)
    
    try {
      // Answers typed in Latin letters become English; if that fails or takes
      // too long, the anketa goes as the candidate wrote it
      const translated = await translateAnswers(formData)
      const data = { ...formData, ...translated }
      if (Object.keys(translated).length) setFormData(data)
      const pdfBlob = await buildAnketaPdf(data)
      const url = URL.createObjectURL(pdfBlob)
      setPdfUrl(url)
      pdfBlobRef.current = pdfBlob

      setCurrentStep(3)
      submitAnketa(pdfBlob, data)
    } catch (error) {
      console.error('Error generating PDF:', error)
      alert(t.pdfError)
    } finally {
      setIsGenerating(false)
    }
  }

  // Sends answers, the PDF and the processed photos to the server, which
  // stores them and passes them to Bitrix24 and the work email
  const submitAnketa = async (pdfBlob, data = formData) => {
    setSendStatus('sending')
    try {
      const answers = Object.fromEntries(
        Object.entries(data).filter(([key]) => !PHOTO_FIELDS.includes(key))
      )
      const sent = await sendLead('anketa', {
        answers,
        website: honeypotRef.current,
        // Where the face is on the round photo: the cabinet rebuilds the PDF with it
        selfieFocus: formData.selfiePhoto?.focus,
        files: {
          pdf: await blobToDataUrl(pdfBlob),
          selfie: formData.selfiePhoto?.dataUrl,
          full_body: formData.fullBodyPhoto?.dataUrl,
          additional: formData.additionalPhoto1?.dataUrl,
          additional2: formData.additionalPhoto2?.dataUrl,
          additional3: formData.additionalPhoto3?.dataUrl,
        },
      })
      const link = sent?.share ? `${window.location.origin}/api/a/${sent.share}` : ''
      setShareLink(link)
      setSendStatus('sent')
      // Sent: answers and photos no longer wait on this device (a shared or
      // family phone would show them to the next person)
      clearDraft()
      // The anketa goes to WhatsApp too, as on the first version of the site:
      // only now, since leaving the page earlier would cut off the upload
      openWhatsApp(true, link)
    } catch (err) {
      setSendError(err.message)
      setSendStatus('error')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    honeypotRef.current = e.target.website?.value || ''
    // Answers restored from an older draft may still have Russian letters
    const field = [...e.target.elements].find((el) => el.type === 'text' && CYRILLIC.test(el.value))
    if (field) {
      field.setCustomValidity(t.latinOnly)
      field.reportValidity()
      showLatinHint()
      return
    }
    await generatePDF()
  }

  const handleDownloadPDF = () => {
    if (pdfUrl) {
      const link = document.createElement('a')
      link.href = pdfUrl
      link.download = `BuySun_Resume_${formData.firstName}_${formData.lastName}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
  }

  // The candidate's message to the agency on WhatsApp. After a successful send
  // the anketa and photos are already in the cabinet (find it by the phone);
  // after a failed one the PDF goes by hand.
  const openWhatsApp = (sent, link = '') => {
    const ru = language === 'ru'
    const position = formData.desiredPosition && (ru ? positionRu : positionEn)(formData.desiredPosition)
    const day = (d, m) => (d && m ? `${d}.${m}` : '')
    const from = day(formData.startDay, formData.startMonth)
    const to = day(formData.endDay, formData.endMonth)
    const name = `${formData.firstName} ${formData.lastName}`.trim()
    const manager = String(formData.manager || '').trim()
    // Two paragraphs: who and the anketa, then the details; empty rows dropped
    const [intro, details] = ru
      ? [
          [`Здравствуйте! Меня зовут ${name}.`,
            sent ? 'Я отправил(а) анкету на сайте buysun.kz.' : 'Анкета на сайте не отправилась, PDF пришлю следующим сообщением.',
            link && `${t.waLink}: ${link}`,
            formData.alreadyRegistered && 'Я уже оформлен(а) в BUY SUN, анкета для информации — связываться не нужно.'],
          [`Телефон: ${formData.phone}`,
            position && `Вакансия: ${position}`,
            from && to && `Могу работать: с ${from} по ${to}`,
            manager && `Менеджер: ${manager}`],
        ]
      : [
          [`Hello! My name is ${name}.`,
            sent ? 'I have sent my application form on buysun.kz.' : 'The form on the site was not sent, I will send the PDF in the next message.',
            link && `${t.waLink}: ${link}`,
            formData.alreadyRegistered && 'I am already registered with BUY SUN, the form is for information — no need to contact me.'],
          [`Phone: ${formData.phone}`,
            position && `Position: ${position}`,
            from && to && `Available: ${from} – ${to}`,
            manager && `Manager: ${manager}`],
        ]
    const wa = whatsappLink([intro, details].map((rows) => rows.filter(Boolean).join('\n')).join('\n\n'), CONTACTS.anketaWhatsapp)
    // Opened right after the send, the new tab may be blocked (it no longer
    // follows the click); then this page goes to WhatsApp instead
    if (!window.open(wa, '_blank')) window.location.href = wa
  }
  const handleSendWhatsApp = () => openWhatsApp(sendStatus === 'sent', shareLink)

  // Instagram's own browser may have no clipboard API: then the text field is
  // selected and copied the old way
  const copyLink = async (e) => {
    try {
      await navigator.clipboard.writeText(shareLink)
    } catch {
      const input = e.currentTarget.parentElement.querySelector('input')
      input.select()
      document.execCommand('copy')
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  const shareAnketa = () => {
    navigator.share({ title: 'BUY SUN', url: shareLink }).catch(() => {})
  }

  const handleClose = () => {
    setCurrentStep(1)
    setPdfUrl(null)
    onClose()
  }

  if (!isOpen) return null

  return (
    <motion.div 
      className="modal-overlay resume-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={handleClose}
    >
      <motion.div 
        className="modal-content resume-modal"
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="modal-close" onClick={handleClose}>×</button>
        
        {/* Header with brand */}
        <div className="resume-header">
          <div className="resume-brand">BUY<br/>SUN</div>
          <div className="resume-header-content">
            <h1 className="resume-main-title">{t.title}</h1>
            <p className="resume-main-subtitle">{t.subtitle}</p>
          </div>
          <div className="language-switcher">
            <button 
              className={`lang-btn ${language === 'ru' ? 'active' : ''}`}
              onClick={() => setLanguage('ru')}
            >
              RU
            </button>
            <button 
              className={`lang-btn ${language === 'en' ? 'active' : ''}`}
              onClick={() => setLanguage('en')}
            >
              EN
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {/* Step 1: Instructions */}
          {currentStep === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="resume-step step-instructions"
            >
              <div className="steps-container">
                <div className="step-card">
                  <div className="step-number">1</div>
                  <div className="step-icon">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                      <polyline points="14,2 14,8 20,8"/>
                      <line x1="16" y1="13" x2="8" y2="13"/>
                      <line x1="16" y1="17" x2="8" y2="17"/>
                      <polyline points="10,9 9,9 8,9"/>
                    </svg>
                  </div>
                  <h3 className="step-title">{t.step1Title}</h3>
                  <p className="step-desc">{t.step1Desc}</p>
                </div>

                <div className="step-card">
                  <div className="step-number">2</div>
                  <div className="step-icon">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                      <polyline points="17,8 12,3 7,8"/>
                      <line x1="12" y1="3" x2="12" y2="15"/>
                    </svg>
                  </div>
                  <h3 className="step-title">{t.step2Title}</h3>
                  <p className="step-desc">{t.step2Desc}</p>
                </div>

                <div className="step-card">
                  <div className="step-number">3</div>
                  <div className="step-icon">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                      <polyline points="22,4 12,14.01 9,11.01"/>
                    </svg>
                  </div>
                  <h3 className="step-title">{t.step3Title}</h3>
                  <p className="step-desc">{t.step3Desc}</p>
                </div>

                <div className="step-card">
                  <div className="step-number">4</div>
                  <div className="step-icon">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>
                    </svg>
                  </div>
                  <h3 className="step-title">{t.step4Title}</h3>
                  <p className="step-desc">{t.step4Desc}</p>
                </div>
              </div>

              <section className="fill-tips" aria-labelledby="fill-tips-title">
                <h3 id="fill-tips-title">{t.tipsTitle}</h3>
                <ul>
                  {t.tips.map(([title, text]) => (
                    <li key={title}><strong>{title}</strong><span>{text}</span></li>
                  ))}
                </ul>
              </section>

              <p className="all-fields-note">{t.allFieldsRequired}</p>

              <button 
                className="start-form-btn"
                onClick={() => setCurrentStep(2)}
              >
                {hasDraft ? t.continueForm : t.startForm}
              </button>
            </motion.div>
          )}

          {/* Step 2: Form */}
          {currentStep === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="resume-step step-form"
            >
              <button className="back-btn" onClick={() => setCurrentStep(1)}>
                ← {t.back}
              </button>

              <div className={`draft-notice${hasDraft ? ' restored' : ''}`}>
                <p>{hasDraft ? `${t.draftRestored} ${t.draftNote}` : t.draftNote}</p>
                {hasDraft && (
                  <button type="button" className="draft-reset-btn" onClick={startOver}>
                    {t.startOver}
                  </button>
                )}
              </div>

              {latinHint && <div className="latin-hint" role="alert">{t.latinOnly}</div>}

              <form className="resume-form" onSubmit={handleSubmit} ref={formRef}>
                <h2 className="resume-form-title">Заполните резюме</h2>
                
                <section className="form-section">
                  <h3 className="section-title">Основная информация</h3>
                  
                  <div className="form-row">
                    <div className="form-group">
                      <label>Имя (на англ.)</label>
                      <input type="text" name="firstName" maxLength={maxLength('firstName')} value={formData.firstName} onChange={handleChange} placeholder="Введите ваше имя" required />
                    </div>
                    <div className="form-group">
                      <label>Фамилия (на англ.)</label>
                      <input type="text" name="lastName" maxLength={maxLength('lastName')} value={formData.lastName} onChange={handleChange} placeholder="Введите вашу фамилию" required />
                    </div>
                  </div>
                  
                  <div className="form-row">
                    <div className="form-group">
                      <label>Номер телефона</label>
                      <input type="tel" name="phone" maxLength={maxLength('phone')} value={formData.phone} onChange={handleChange} placeholder="Введите ваш номер телефона" required />
                    </div>
                    <div className="form-group">
                      <label>Email</label>
                      <input type="email" name="email" maxLength={maxLength('email')} value={formData.email} onChange={handleChange} placeholder="Введите ваш email" required />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Логин в Instagram (без @)</label>
                      <input type="text" name="instagram" maxLength={maxLength('instagram')} value={formData.instagram} onChange={handleChange} placeholder="Введите ваш логин в Instagram" />
                    </div>
                  </div>
                  <p className="form-hint">Телефон, email и Instagram видит только менеджер BUY SUN. В резюме для работодателя они не попадают.</p>
                  
                  <div className="form-row">
                    <div className="form-group">
                      <label>Город проживания (на английском)</label>
                      <input type="text" name="city" maxLength={maxLength('city')} value={formData.city} onChange={handleChange} placeholder="e.g. Almaty, Astana" required />
                    </div>
                    <div className="form-row-inline">
                      <div className="form-group">
                        <label>Возраст</label>
                        <input type="number" name="age" value={formData.age} onChange={handleChange} required />
                      </div>
                      <div className="form-group">
                        <label>Дата рождения</label>
                        <input type="date" name="birthDate" value={formData.birthDate} onChange={handleChange} required />
                      </div>
                    </div>
                  </div>
                  
                  <div className="form-row">
                    <div className="form-group">
                      <label>Семейное положение</label>
                      <select name="maritalStatus" value={formData.maritalStatus} onChange={handleChange} required>
                        <option value="">---</option>
                        <option value="single">Холост/Не замужем</option>
                        <option value="married">Женат/Замужем</option>
                        <option value="divorced">Разведен/Разведена</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Гражданство (на английском)</label>
                      <input type="text" name="citizenship" maxLength={maxLength('citizenship')} value={formData.citizenship} onChange={handleChange} placeholder="e.g. Kazakhstan, Russia" required />
                    </div>
                    <div className="form-group">
                      <label>Пол</label>
                      <select name="gender" value={formData.gender} onChange={handleChange} required>
                        <option value="">---</option>
                        <option value="male">Мужской</option>
                        <option value="female">Женский</option>
                      </select>
                    </div>
                  </div>
                  
                  <div className="form-row">
                    <div className="form-group">
                      <label>Рост (см)</label>
                      <input type="number" name="height" value={formData.height} onChange={handleChange} min="100" max="230" placeholder="например, 164" required />
                    </div>
                    <div className="form-group">
                      <label>Вес (кг)</label>
                      <input type="number" name="weight" value={formData.weight} onChange={handleChange} min="30" max="200" placeholder="например, 58" required />
                    </div>
                  </div>
                </section>

                <section className="form-section">
                  <h3 className="section-title">Уровень владения языками</h3>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Русский</label>
                      <select name="russian" value={formData.russian} onChange={handleChange} required>
                        <option value="">---</option>
                        <option value="C2">C2</option>
                        <option value="C1">C1</option>
                        <option value="B2">B2</option>
                        <option value="B1">B1</option>
                        <option value="A2">A2</option>
                        <option value="A1">A1</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Английский</label>
                      <select name="english" value={formData.english} onChange={handleChange} required>
                        <option value="">---</option>
                        <option value="C2">C2</option>
                        <option value="C1">C1</option>
                        <option value="B2">B2</option>
                        <option value="B1">B1</option>
                        <option value="A2">A2</option>
                        <option value="A1">A1</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Турецкий</label>
                      <select name="turkish" value={formData.turkish} onChange={handleChange} required>
                        <option value="">---</option>
                        <option value="C2">C2</option>
                        <option value="C1">C1</option>
                        <option value="B2">B2</option>
                        <option value="B1">B1</option>
                        <option value="A2">A2</option>
                        <option value="A1">A1</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Дополнительный язык</label>
                      <input type="text" name="additionalLanguage" maxLength={maxLength('additionalLanguage')} value={formData.additionalLanguage} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                      <label>Уровень владения дополнительным языком</label>
                      <select name="additionalLanguageLevel" value={formData.additionalLanguageLevel} onChange={handleChange}>
                        <option value="">---</option>
                        <option value="C2">C2</option>
                        <option value="C1">C1</option>
                        <option value="B2">B2</option>
                        <option value="B1">B1</option>
                        <option value="A2">A2</option>
                        <option value="A1">A1</option>
                      </select>
                    </div>
                  </div>
                </section>

                <section className="form-section">
                  <h3 className="section-title">Образование (необязательно)</h3>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Учебное учреждение (на англ.)</label>
                      <input type="text" name="institution" maxLength={maxLength('institution')} value={formData.institution} onChange={handleChange} placeholder="Введите название учебного учреждения" />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Специальность (на англ.)</label>
                      <input type="text" name="specialty" maxLength={maxLength('specialty')} value={formData.specialty} onChange={handleChange} placeholder="Введите специальность" />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Начало учебы (только год)</label>
                      <input type="number" name="studyStart" value={formData.studyStart} onChange={handleChange} min="1950" max="2026" />
                    </div>
                    <div className="form-group">
                      <label>Окончание учебы (только год)</label>
                      <input type="number" name="studyEnd" value={formData.studyEnd} onChange={handleChange} min="1950" max="2030" />
                    </div>
                  </div>
                  <div className="form-group checkbox-group">
                    <label>
                      <input type="checkbox" name="alreadyRegistered" checked={Boolean(formData.alreadyRegistered)} onChange={handleChange} />
                      Я уже оформлен(а) в BUY SUN, заполняю анкету для информации
                    </label>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Менеджер (имя консультанта)</label>
                      <input type="text" name="manager" maxLength={maxLength('manager')} value={formData.manager} onChange={handleChange} placeholder="Имя менеджера, который вас консультировал" />
                    </div>
                  </div>
                </section>

                <section className="form-section">
                  <h3 className="section-title">Опыт работы</h3>
                  <p className="form-hint">Укажите минимум 2 места работы, лучше 3. Подойдут подработка, практика, сезонная работа, волонтёрство.</p>

                  <div className="work-experience-block">
                    <h4>Первое место (обязательно)</h4>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Название компании (на англ.)</label>
                        <input type="text" name="company1" maxLength={maxLength('company1')} value={formData.company1} onChange={handleChange} placeholder="Введите название компании" required />
                      </div>
                      <div className="form-group">
                        <label>Страна компании</label>
                        <select name="country1" value={formData.country1} onChange={handleChange} required>
                          <option value="">---</option>
                          <option value="Kazakhstan">Казахстан</option>
                          <option value="Turkey">Турция</option>
                          <option value="Russia">Россия</option>
                          <option value="Other">Другое</option>
                        </select>
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Должность (на англ.)</label>
                        <input type="text" name="position1" maxLength={maxLength('position1')} value={formData.position1} onChange={handleChange} placeholder="Введите должность" required />
                      </div>
                      <div className="form-row-inline">
                        <div className="form-group">
                          <label>Начало работы (только год)</label>
                          <input type="number" name="workStart1" value={formData.workStart1} onChange={handleChange} min="1950" max="2026" required />
                        </div>
                        <div className="form-group">
                          <label>Окончание работы (только год)</label>
                          <input type="number" name="workEnd1" value={formData.workEnd1} onChange={handleChange} min="1950" max="2026" required />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="work-experience-block">
                    <h4>Второе место (обязательно)</h4>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Название компании (на англ.)</label>
                        <input type="text" name="company2" maxLength={maxLength('company2')} value={formData.company2} onChange={handleChange} required />
                      </div>
                      <div className="form-group">
                        <label>Страна компании</label>
                        <select name="country2" value={formData.country2} onChange={handleChange} required>
                          <option value="">---</option>
                          <option value="Kazakhstan">Казахстан</option>
                          <option value="Turkey">Турция</option>
                          <option value="Russia">Россия</option>
                          <option value="Other">Другое</option>
                        </select>
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Должность (на англ.)</label>
                        <input type="text" name="position2" maxLength={maxLength('position2')} value={formData.position2} onChange={handleChange} required />
                      </div>
                      <div className="form-row-inline">
                        <div className="form-group">
                          <label>Начало работы (только год)</label>
                          <input type="number" name="workStart2" value={formData.workStart2} onChange={handleChange} min="1950" max="2026" required />
                        </div>
                        <div className="form-group">
                          <label>Окончание работы (только год)</label>
                          <input type="number" name="workEnd2" value={formData.workEnd2} onChange={handleChange} min="1950" max="2026" required />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="work-experience-block">
                    <h4>Третье место (желательно)</h4>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Название компании (на англ.)</label>
                        <input type="text" name="company3" maxLength={maxLength('company3')} value={formData.company3} onChange={handleChange} />
                      </div>
                      <div className="form-group">
                        <label>Страна компании</label>
                        <select name="country3" value={formData.country3} onChange={handleChange}>
                          <option value="">---</option>
                          <option value="Kazakhstan">Казахстан</option>
                          <option value="Turkey">Турция</option>
                          <option value="Russia">Россия</option>
                          <option value="Other">Другое</option>
                        </select>
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Должность (на англ.)</label>
                        <input type="text" name="position3" maxLength={maxLength('position3')} value={formData.position3} onChange={handleChange} />
                      </div>
                      <div className="form-row-inline">
                        <div className="form-group">
                          <label>Начало работы (только год)</label>
                          <input type="number" name="workStart3" value={formData.workStart3} onChange={handleChange} min="1950" max="2026" />
                        </div>
                        <div className="form-group">
                          <label>Окончание работы (только год)</label>
                          <input type="number" name="workEnd3" value={formData.workEnd3} onChange={handleChange} min="1950" max="2026" />
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="form-section">
                  <h3 className="section-title">Дополнительная информация</h3>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Являетесь ли вы студентом?</label>
                      <select name="isStudent" value={formData.isStudent} onChange={handleChange} required>
                        <option value="">---</option>
                        <option value="yes">Да</option>
                        <option value="no">Нет</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Желаемая вакансия</label>
                      <select name="desiredPosition" value={formData.desiredPosition} onChange={handleChange} required>
                        <option value="">---</option>
                        {POSITIONS.map(([code, ru]) => <option key={code} value={code}>{ru}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="form-group checkbox-group">
                    <label>
                      <input type="checkbox" name="readyToWorkPermanently" checked={formData.readyToWorkPermanently} onChange={handleChange} />
                      Готов работать постоянно
                    </label>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>С какого месяца вы готовы начать работу?</label>
                      <div className="form-row-inline">
                        <select name="startMonth" value={formData.startMonth} onChange={handleChange} required>
                          <option value="">Выберите месяц</option>
                          <option value="01">Январь</option>
                          <option value="02">Февраль</option>
                          <option value="03">Март</option>
                          <option value="04">Апрель</option>
                          <option value="05">Май</option>
                          <option value="06">Июнь</option>
                          <option value="07">Июль</option>
                          <option value="08">Август</option>
                          <option value="09">Сентябрь</option>
                          <option value="10">Октябрь</option>
                          <option value="11">Ноябрь</option>
                          <option value="12">Декабрь</option>
                        </select>
                        <select name="startDay" value={formData.startDay} onChange={handleChange} required>
                          <option value="">Выберите день</option>
                          {Array.from({ length: 31 }, (_, i) => i + 1).map(day => (
                            <option key={day} value={String(day).padStart(2, '0')}>{day}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="form-group">
                      <label>До какого месяца планируете работать?</label>
                      <div className="form-row-inline">
                        <select name="endMonth" value={formData.endMonth} onChange={handleChange} required>
                          <option value="">Выберите месяц</option>
                          <option value="01">Январь</option>
                          <option value="02">Февраль</option>
                          <option value="03">Март</option>
                          <option value="04">Апрель</option>
                          <option value="05">Май</option>
                          <option value="06">Июнь</option>
                          <option value="07">Июль</option>
                          <option value="08">Август</option>
                          <option value="09">Сентябрь</option>
                          <option value="10">Октябрь</option>
                          <option value="11">Ноябрь</option>
                          <option value="12">Декабрь</option>
                        </select>
                        <select name="endDay" value={formData.endDay} onChange={handleChange} required>
                          <option value="">Выберите день</option>
                          {Array.from({ length: 31 }, (_, i) => i + 1).map(day => (
                            <option key={day} value={String(day).padStart(2, '0')}>{day}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Ваши хобби</label>
                      <input type="text" name="hobbies" maxLength={maxLength('hobbies')} value={formData.hobbies} onChange={handleChange} placeholder="Введите ваши хобби" required />
                    </div>
                    <div className="form-group">
                      <label>Пройденные курсы или сертификаты</label>
                      <input type="text" name="courses" maxLength={maxLength('courses')} value={formData.courses} onChange={handleChange} placeholder="Введите курсы" required />
                    </div>
                  </div>
                </section>

                <section className="form-section">
                  <h3 className="section-title">Фотографии</h3>
                  <div className="photo-requirements">
                    <p><strong>Требования к фотографиям:</strong></p>
                    <ul>
                      <li>Фотографии должны быть хорошего качества</li>
                      <li>Без солнцезащитных очков</li>
                      <li>Без фото с телефоном у зеркала</li>
                      <li>Без купальников</li>
                      <li>Без цветов на руках</li>
                      <li>Не фото издалека</li>
                      <li>Чем лучше фото — тем больше шанс одобрения вакансии!</li>
                      <li><strong>Фото для главной должно быть более официальным!</strong></li>
                      <li>Нужно 5 фото: главное (на первой странице анкеты), в полный рост и ещё 3 — эти 4 будут на второй странице</li>
                    </ul>
                  </div>
                  <PhotoField
                    name="selfiePhoto"
                    label="Главная фотография (лицо, официальная)"
                    required
                    state={photoFieldState('selfiePhoto')}
                    t={t}
                    onChange={handlePhotoChange}
                    onFocusChange={handleSelfieFocusChange}
                  />
                  <PhotoField
                    name="fullBodyPhoto"
                    label="Фотография в полный рост (обязательно)"
                    required
                    state={photoFieldState('fullBodyPhoto')}
                    t={t}
                    onChange={handlePhotoChange}
                  />
                  {[1, 2, 3].map((n) => (
                    <PhotoField
                      key={n}
                      name={`additionalPhoto${n}`}
                      label={`Ещё фото ${n} из 3 (обязательно)`}
                      required
                      state={photoFieldState(`additionalPhoto${n}`)}
                      t={t}
                      onChange={handlePhotoChange}
                    />
                  ))}
                  <div className="form-group">
                    <label>Откуда вы о нас узнали?</label>
                    <select name="source" value={formData.source || ''} onChange={handleChange} required>
                      <option value="">---</option>
                      <option value="instagram">Instagram</option>
                      <option value="tiktok">TikTok</option>
                      <option value="advertisement">Реклама</option>
                      <option value="threads">Threads</option>
                      <option value="2gis">2ГИС</option>
                      <option value="friend">Рекомендации друзей</option>
                    </select>
                  </div>
                </section>

                <input {...honeypotProps} />
                <div className="form-group checkbox-group consent-group">
                  <label>
                    <input type="checkbox" name="consent" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
                    {t.consent}
                  </label>
                </div>

                <div className="form-submit-section">
                  <button type="submit" className="resume-submit-btn" disabled={isGenerating || isPhotoBusy}>
                    {isGenerating ? t.generating : t.submit}
                  </button>
                  <p className="submit-note">При нажатии кнопки «Отправить резюме» вы соглашаетесь с достоверностью указанной информации.</p>
                </div>
              </form>
            </motion.div>
          )}

          {/* Step 3: Result */}
          {currentStep === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="resume-step step-result"
            >
              <div className="result-content">
                {sendStatus === 'sent' && (
                  <div className="success-icon">
                    <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="#0090FF" strokeWidth="2">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                      <polyline points="22,4 12,14.01 9,11.01"/>
                    </svg>
                  </div>
                )}
                <h2 className="result-title" role="status">
                  {sendStatus === 'sent' ? t.sentTitle : sendStatus === 'error' ? t.errorTitle : t.sendingTitle}
                </h2>
                <p className="result-desc">
                  {sendStatus === 'sent' ? t.sentDesc : sendStatus === 'error' ? t.errorDesc : t.sendingDesc}
                </p>
                {sendStatus === 'error' && (
                  <>
                    <p className="send-error" role="alert">{sendError}</p>
                    <button className="retry-btn" onClick={() => submitAnketa(pdfBlobRef.current)}>
                      {t.retry}
                    </button>
                  </>
                )}

                {sendStatus === 'sent' && shareLink && (
                  <div className="share-link">
                    <p className="share-link-title">{t.linkTitle}</p>
                    <div className="share-link-row">
                      <input readOnly value={shareLink} onFocus={(e) => e.target.select()} aria-label={t.linkTitle} />
                      <button type="button" onClick={copyLink}>{copied ? t.copied : t.copyLink}</button>
                      {typeof navigator !== 'undefined' && navigator.share && (
                        <button type="button" onClick={shareAnketa}>{t.shareLink}</button>
                      )}
                    </div>
                    <p className="share-link-hint">{t.linkHint}</p>
                  </div>
                )}

                <div className="result-buttons">
                  {sendStatus !== 'sending' && (
                    <button className="whatsapp-btn" onClick={handleSendWhatsApp}>
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                      </svg>
                      {t.sendWhatsApp}
                    </button>
                  )}
                  <button className="download-btn" onClick={handleDownloadPDF}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                      <polyline points="7,10 12,15 17,10"/>
                      <line x1="12" y1="15" x2="12" y2="3"/>
                    </svg>
                    {t.downloadPdf}
                  </button>
                </div>

                <div className="result-secondary">
                  <button className="back-to-start-btn" onClick={() => {
                    setCurrentStep(2)
                    setPdfUrl(null)
                  }}>
                    {t.editForm}
                  </button>
                  <button className="back-to-start-btn" onClick={startOver}>
                    {t.newForm}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  )
}

export default ResumeModal
