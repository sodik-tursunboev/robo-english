'use client';
import { useEffect } from 'react';
import { warmUpEnglishVoice } from '@/lib/speech';

export default function VoiceInit() {
  useEffect(() => { warmUpEnglishVoice(); }, []);
  return null;
}
