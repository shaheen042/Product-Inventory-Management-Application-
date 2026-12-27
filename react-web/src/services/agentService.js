import api from './api';

export async function sendAgentMessage(message, history = []) {
  const { data } = await api.post(
    '/agent/chat',
    { message, history },
    { timeout: 45000 }
  );
  return data;
}

export async function sendAgentVoice(audioBlob, history = []) {
  const formData = new FormData();
  formData.append('audio', audioBlob, 'command.webm');
  formData.append('history', JSON.stringify(history));

  const { data } = await api.post('/agent/voice', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 45000,
  });
  return data;
}

export async function confirmAgentAction(actionId) {
  const { data } = await api.post('/agent/confirm', { actionId }, { timeout: 30000 });
  return data;
}
