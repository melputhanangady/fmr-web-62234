import { useState, useCallback } from 'react';
import { editMessage, deleteMessage, canEditOrDelete } from '../services/chatService';
import { validateMessageEdit } from '../utils/validation';
import type { Message } from '../types';
import toast from 'react-hot-toast';

interface UseMessageActionsProps {
  matchId: string;
  userId: string;
}

export const useMessageActions = ({ matchId, userId }: UseMessageActionsProps) => {
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const canEdit = useCallback((message: Message) => {
    return canEditOrDelete(message, userId);
  }, [userId]);

  const canDelete = useCallback((message: Message) => {
    return canEditOrDelete(message, userId);
  }, [userId]);

  const startEdit = useCallback((message: Message) => {
    if (!canEdit(message)) {
      toast.error('This message cannot be edited');
      return;
    }
    
    setEditingMessageId(message.id);
    setEditingText(message.text);
  }, [canEdit]);

  const cancelEdit = useCallback(() => {
    setEditingMessageId(null);
    setEditingText('');
  }, []);

  const saveEdit = useCallback(async () => {
    if (!matchId) {
      toast.error('Chat not ready');
      return;
    }
    
    if (!editingMessageId || !editingText.trim()) {
      toast.error('Please enter a message');
      return;
    }

    setIsLoading(true);
    try {
      await editMessage(matchId, editingMessageId, userId, editingText.trim());
      setEditingMessageId(null);
      setEditingText('');
      toast.success('Message updated');
    } catch (error) {
      console.error('Error editing message:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to edit message');
    } finally {
      setIsLoading(false);
    }
  }, [matchId, editingMessageId, editingText, userId]);

  const handleDelete = useCallback(async (message: Message) => {
    if (!matchId) {
      toast.error('Chat not ready');
      return;
    }
    
    if (!canDelete(message)) {
      toast.error('This message cannot be deleted');
      return;
    }

    const confirmed = window.confirm('Are you sure you want to delete this message?');
    if (!confirmed) return;

    setIsLoading(true);
    try {
      await deleteMessage(matchId, message.id, userId);
      toast.success('Message deleted');
    } catch (error) {
      console.error('Error deleting message:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete message');
    } finally {
      setIsLoading(false);
    }
  }, [matchId, userId, canDelete]);

  return {
    editingMessageId,
    editingText,
    isLoading,
    canEdit,
    canDelete,
    startEdit,
    cancelEdit,
    saveEdit,
    handleDelete,
    setEditingText
  };
};
