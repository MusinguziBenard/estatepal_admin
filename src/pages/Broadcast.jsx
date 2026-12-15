import { useState } from 'react';
import { Megaphone, Send } from 'lucide-react';
import { broadcastPush } from '../api/admin';
import { Card, Button, Input, Textarea, Alert } from '../components/ui';
import { useConfirm } from '../context/ConfirmContext';

export default function Broadcast() {
  const { confirm, notice } = useConfirm();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const send = async () => {
    if (!title.trim() || !body.trim()) {
      setToast({ type: 'error', msg: 'Title and message are required' });
      return;
    }
    const ok = await confirm({
      title: 'Send broadcast?',
      message: 'This push notification will go to all users who have notifications enabled.',
      confirmLabel: 'Send to everyone',
    });
    if (!ok) return;
    setLoading(true);
    try {
      await broadcastPush({ title: title.trim(), body: body.trim() });
      setToast({ type: 'success', msg: 'Broadcast sent to all users' });
      setTitle('');
      setBody('');
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Megaphone className="w-6 h-6 text-brand-600" /> Broadcast
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">Send a push notification to all app users</p>
      </div>
      {toast && (
        <Alert type={toast.type} onClose={() => setToast(null)}>
          {toast.msg}
        </Alert>
      )}
      <Card className="p-5 max-w-xl space-y-4">
        <Input
          label={`Title (${title.length}/80)`}
          maxLength={80}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <Textarea
          label={`Message (${body.length}/200)`}
          maxLength={200}
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <div className="flex justify-end">
          <Button loading={loading} onClick={send}>
            <Send className="w-4 h-4" /> Send broadcast
          </Button>
        </div>
      </Card>
    </div>
  );
}
