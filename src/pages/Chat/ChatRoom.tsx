import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { useAuth } from '../../contexts/AuthContext';
import { db } from '../../config/firebase';
import { subscribeToMessages, sendMessage, markMessagesAsRead, subscribeToTypingIndicators, clearTypingIndicator } from '../../services/chatService';
import type { Message } from '../../types';
import toast from 'react-hot-toast';
import { useTypingIndicator } from '../../hooks/useTypingIndicator';
import { useMessageActions } from '../../hooks/useMessageActions';

const ChatRoom: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [otherUser, setOtherUser] = useState<{ id: string; name: string; photos: string[] } | null>(null);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [otherUserName, setOtherUserName] = useState('');
  const [matchId, setMatchId] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { currentUser } = useAuth();
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();

  // Custom hooks
  const { handleTyping, stopTyping } = useTypingIndicator({
    matchId: matchId,
    userId: currentUser?.uid || '',
    userName: currentUser?.displayName || 'User'
  });

  const {
    editingMessageId,
    editingText,
    isLoading: editLoading,
    canEdit,
    canDelete,
    startEdit,
    cancelEdit,
    saveEdit,
    handleDelete,
    setEditingText
  } = useMessageActions({
    matchId: matchId,
    userId: currentUser?.uid || ''
  });

  useEffect(() => {
    if (!currentUser || !userId) return;

    const loadChatData = async () => {
      try {
        setLoading(true);
        
        // Get other user's profile
        const otherUserRef = doc(db, 'users', userId);
        const otherUserDoc = await getDoc(otherUserRef);
        
        if (!otherUserDoc.exists()) {
          toast.error('User not found');
          navigate('/matches');
          return;
        }

        const otherUserData = otherUserDoc.data();
        setOtherUser({
          id: userId,
          name: otherUserData.name,
          photos: otherUserData.photos || []
        });

        // Find the match ID
        const userRef = doc(db, 'users', currentUser.uid);
        const userDoc = await getDoc(userRef);
        
        if (userDoc.exists()) {
          const userData = userDoc.data();
          const matchIds = userData.matches || [];
          
          // Find match that contains both users
          let matchId = '';
          for (const id of matchIds) {
            const matchRef = doc(db, 'matches', id);
            const matchDoc = await getDoc(matchRef);
            
            if (matchDoc.exists()) {
              const matchData = matchDoc.data();
              if (matchData.users.includes(userId)) {
                matchId = id;
                break;
              }
            }
          }

          if (matchId) {
            setMatchId(matchId); // Set the matchId state for hooks
            
            // Subscribe to messages
            const unsubscribeMessages = subscribeToMessages(matchId, (newMessages) => {
              setMessages(newMessages);
              setLoading(false);
            });

            // Subscribe to typing indicators
            const unsubscribeTyping = subscribeToTypingIndicators(matchId, currentUser.uid, (isTyping, userName) => {
              setOtherUserTyping(isTyping);
              setOtherUserName(userName);
            });

            // Mark messages as read
            await markMessagesAsRead(matchId, currentUser.uid);

            return () => {
              unsubscribeMessages();
              unsubscribeTyping();
            };
          } else {
            toast.error('Match not found');
            navigate('/matches');
          }
        }
      } catch (error) {
        console.error('Error loading chat data:', error);
        toast.error('Failed to load chat');
        navigate('/matches');
      }
    };

    loadChatData();
  }, [currentUser, userId, navigate]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newMessage.trim() || !currentUser || !userId || sending || !matchId) return;

    try {
      setSending(true);
      
      const messageId = await sendMessage(matchId, currentUser.uid, newMessage.trim());
      setNewMessage('');
      
      // Clear typing indicator when message is sent
      await clearTypingIndicator(matchId, currentUser.uid);
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
          <p className="mt-4 text-gray-600">Loading chat...</p>
        </div>
    </div>
    );
  }

  if (!otherUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">User not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 flex flex-col">
      {/* Chat Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 px-4 py-4">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/matches')}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          
          <img
            src={otherUser.photos[0] || '/default-avatar.png'}
            alt={otherUser.name}
            className="w-10 h-10 rounded-full object-cover"
          />
          
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{otherUser.name}</h2>
            <p className="text-sm text-gray-500">Online</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-8">
            <p>Start the conversation!</p>
          </div>
        ) : (
          messages.map((message) => {
            // Skip deleted messages
            if (message.isDeleted) {
              return (
                <div key={message.id} className={`flex ${message.senderId === currentUser?.uid ? 'justify-end' : 'justify-start'}`}>
                  <div className="max-w-xs lg:max-w-md px-4 py-2 rounded-2xl bg-gray-100 text-gray-500 italic">
                    <p className="text-sm">This message was deleted</p>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={message.id}
                className={`flex ${message.senderId === currentUser?.uid ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
                    message.senderId === currentUser?.uid
                      ? 'bg-primary-500 text-white'
                      : 'bg-white text-gray-900'
                  }`}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    if (message.senderId === currentUser?.uid && canEdit(message)) {
                      // Show context menu for own messages
                      const menu = document.createElement('div');
                      menu.className = 'fixed bg-white border border-gray-200 rounded-lg shadow-lg z-50 py-1';
                      menu.style.left = `${e.pageX}px`;
                      menu.style.top = `${e.pageY}px`;
                      
                      const editBtn = document.createElement('button');
                      editBtn.className = 'w-full px-4 py-2 text-left hover:bg-gray-100 text-sm';
                      editBtn.textContent = 'Edit';
                      editBtn.onclick = () => {
                        startEdit(message);
                        document.body.removeChild(menu);
                      };
                      
                      const deleteBtn = document.createElement('button');
                      deleteBtn.className = 'w-full px-4 py-2 text-left hover:bg-gray-100 text-sm text-red-600';
                      deleteBtn.textContent = 'Delete';
                      deleteBtn.onclick = () => {
                        handleDelete(message);
                        document.body.removeChild(menu);
                      };
                      
                      menu.appendChild(editBtn);
                      menu.appendChild(deleteBtn);
                      document.body.appendChild(menu);
                      
                      // Remove menu when clicking outside
                      const removeMenu = () => {
                        if (document.body.contains(menu)) {
                          document.body.removeChild(menu);
                        }
                        document.removeEventListener('click', removeMenu);
                      };
                      setTimeout(() => document.addEventListener('click', removeMenu), 0);
                    }
                  }}
                >
                  {editingMessageId === message.id ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        className="w-full px-2 py-1 bg-white text-gray-900 rounded border"
                        autoFocus
                      />
                      <div className="flex space-x-2">
                        <button
                          onClick={saveEdit}
                          disabled={editLoading}
                          className="px-3 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600 disabled:opacity-50"
                        >
                          Save
                        </button>
                        <button
                          onClick={cancelEdit}
                          disabled={editLoading}
                          className="px-3 py-1 bg-gray-500 text-white text-xs rounded hover:bg-gray-600 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (() => {
                    const promptReplyIndex = message.text.indexOf(' Re: ');
                    const isPromptReply = promptReplyIndex > -1;
                    const question = isPromptReply ? message.text.slice(0, promptReplyIndex).trim() : '';
                    const answer = isPromptReply ? message.text.slice(promptReplyIndex + 5).trim() : message.text;

                    return (
                    <>
                      {isPromptReply ? (
                        <div className="space-y-2">
                          <p className="text-sm font-semibold">{question}</p>
                          <div className={`rounded-xl px-3 py-2.5 text-sm ${
                            message.senderId === currentUser?.uid
                              ? 'bg-white/20 border border-white/30 text-white'
                              : 'bg-gray-50 border border-gray-200 text-gray-900'
                          }`}>
                            {answer}
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm">{message.text}</p>
                      )}
                      {message.isEdited && (
                        <p className={`text-xs mt-1 ${
                          message.senderId === currentUser?.uid
                            ? 'text-primary-100'
                            : 'text-gray-500'
                        }`}>
                          Edited
                        </p>
                      )}
                      <div className={`flex items-center justify-between mt-1 ${
                        message.senderId === currentUser?.uid
                          ? 'text-primary-100'
                          : 'text-gray-500'
                      }`}>
                        <p className="text-xs">
                          {formatTime(message.timestamp)}
                        </p>
                        {message.senderId === currentUser?.uid && (
                          <span className="ml-1 text-xs">
                            {message.status === 'sent' && '✓'}
                            {message.status === 'delivered' && '✓✓'}
                            {message.status === 'read' && (
                              <span className="text-blue-300">✓✓</span>
                            )}
                          </span>
                        )}
                      </div>
                    </>
                    );
                  })()}
                </div>
              </div>
            );
          })
        )}
        {otherUserTyping && (
          <div className="flex justify-start">
            <div className="bg-gray-200 px-4 py-2 rounded-2xl">
              <div className="flex items-center space-x-2">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-100"></div>
                  <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-200"></div>
                </div>
                <span className="text-sm text-gray-600">{otherUserName} is typing...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="bg-white border-t border-gray-200 p-4">
        <form onSubmit={handleSendMessage} className="flex space-x-4">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => {
              setNewMessage(e.target.value);
              if (e.target.value.trim()) {
                handleTyping();
              } else {
                stopTyping();
              }
            }}
            placeholder="Type a message..."
            className="flex-1 px-4 py-3 border border-gray-300 rounded-full focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            disabled={sending}
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || sending}
            className="bg-primary-500 hover:bg-primary-600 disabled:bg-gray-300 text-white p-3 rounded-full transition-colors"
          >
            {sending ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatRoom;
