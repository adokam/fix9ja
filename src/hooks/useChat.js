import { useState, useEffect, useRef, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { subscribeToAllMessages, sendMessage, setTyping, subscribeToTyping, markMessageRead, setPresence } from '../firebase/rtdb'
import { uploadVoiceNote } from '../firebase/storage'
import { sanitizeMessage } from '../utils/security'

export const useChat = (jobId) => {
  const { currentUser, userProfile } = useAuth()
  const [messages,     setMessages]     = useState([])
  const [typingUsers,  setTypingUsers]  = useState([])
  const [sending,      setSending]      = useState(false)
  const [voiceLoading, setVoiceLoading] = useState(false)
  const typingTimer = useRef(null)

  useEffect(() => {
    if (!jobId) return
    const unsub = subscribeToAllMessages(jobId, (msgs) => {
      setMessages(msgs)
      msgs.forEach((msg) => { if(msg.senderId !== currentUser?.uid && !msg.read) markMessageRead(jobId, msg.id).catch(()=>{}) })
    })
    return unsub
  }, [jobId, currentUser?.uid])

  useEffect(() => {
    if (!jobId) return
    const unsub = subscribeToTyping(jobId, (users) => setTypingUsers(users.filter((u) => u !== currentUser?.uid)))
    return unsub
  }, [jobId, currentUser?.uid])

  useEffect(() => {
    if (!currentUser) return
    setPresence(currentUser.uid, true).catch(()=>{})
    return () => setPresence(currentUser.uid, false).catch(()=>{})
  }, [currentUser])

  const sendText = useCallback(async (text) => {
    if(!text.trim()||!currentUser||!jobId) return
    setSending(true)
    try { await sendMessage(jobId, {type:'text',text:sanitizeMessage(text),senderId:currentUser.uid,senderName:userProfile?.fullName||'User',read:false}); setTyping(jobId,currentUser.uid,false).catch(()=>{}) }
    finally { setSending(false) }
  }, [jobId,currentUser,userProfile])

  const sendVoice = useCallback(async (blob, dur) => {
    if(!blob||!currentUser||!jobId) return
    setVoiceLoading(true)
    try { const url = await uploadVoiceNote(jobId,blob); await sendMessage(jobId,{type:'voice',audioUrl:url,duration:dur||0,senderId:currentUser.uid,senderName:userProfile?.fullName||'User',read:false}) }
    finally { setVoiceLoading(false) }
  }, [jobId,currentUser,userProfile])

  const sendQuote = useCallback(async (amount,note) => {
    if(!currentUser||!jobId) return
    await sendMessage(jobId,{type:'quote',amount,note:note||'',senderId:currentUser.uid,senderName:userProfile?.fullName||'Artisan',read:false})
  }, [jobId,currentUser,userProfile])

  const sendSystemMessage = useCallback(async (text) => {
    if(!jobId) return
    await sendMessage(jobId,{type:'system',text,senderId:'system',read:true})
  }, [jobId])

  const handleTyping = useCallback(() => {
    if(!currentUser||!jobId) return
    setTyping(jobId,currentUser.uid,true).catch(()=>{})
    if(typingTimer.current) clearTimeout(typingTimer.current)
    typingTimer.current = setTimeout(()=>setTyping(jobId,currentUser.uid,false).catch(()=>{}),2000)
  }, [jobId,currentUser])

  return { messages, typingUsers, sending, voiceLoading, sendText, sendVoice, sendQuote, sendSystemMessage, handleTyping }
}
