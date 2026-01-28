import { useEffect, useState, useCallback } from 'react';
import {
  View, Text, Image, ScrollView, ActivityIndicator, Button,
  Modal, TextInput, TouchableOpacity, StyleSheet, Pressable
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import api from '../../../services/api';
import { MaterialIcons } from '@expo/vector-icons';

export default function NewsDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [news, setNews] = useState<any>(null);
  const [approvals, setApprovals] = useState<any[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState<'content' | 'summary'>('content');
  const [actionLoading, setActionLoading] = useState(false);
  const [comments, setComments] = useState<any[]>([]);
  const [commentText, setCommentText] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);

  const fetchDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [newsRes, approvalsRes, profileRes, pendingRes] = await Promise.all([
        api.get(`/news/${id}`),
        api.get(`/approvals/${id}`),
        api.get(`/profile`),
        api.get('/approvals/pending')
      ]);

      const newsData = newsRes.data.data;
      const pendingNews = pendingRes.data.data.find((n: any) => n.id.toString() === id?.toString());
      const enrichedApprovals = pendingNews?.approvals?.map((a: any) => ({
        approver_id: a.approver_id,
        weight: a.weight,
        approved_at: a.approved_at,
        note: a.note,
        approver: a.approver 
      })) || [];


      setNews(newsData);
      setCurrentUserId(profileRes.data.data.id);
      setApprovals(enrichedApprovals);
    } catch (err) {
      console.error('Error fetching news details:', err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchComments = useCallback(async () => {
    if (!id) return;
    try {
      const res = await api.get(`/comments/news/${id}/comments`);
      setComments(res.data.data || []);
    } catch (err) {
      console.error("Failed to fetch comments:", err);
    }
  }, [id]);

  const handleApprove = useCallback(async () => {
    if (!id) return;
    try {
      setActionLoading(true);
      await api.post(`/approvals/${id}/approve`);
      await fetchDetail();
    } catch (error) {
      console.error("Failed to approve:", error);
    } finally {
      setActionLoading(false);
    }
  }, [id, fetchDetail]);

  const handleReject = useCallback(async () => {
    if (!rejectNote.trim() || !id) return;
    try {
      setActionLoading(true);
      await api.post(`/approvals/${id}/reject`, { note: rejectNote });
      setModalVisible(false);
      setRejectNote('');
      await fetchDetail();
    } catch (error) {
      console.error("Failed to reject:", error);
    } finally {
      setActionLoading(false);
    }
  }, [id, rejectNote, fetchDetail]);

  const submitComment = useCallback(async () => {
    if (!commentText.trim() || !id) return;
    try {
      setCommentLoading(true);
      await api.post(`/comments/news/${id}/comments`, { comment: commentText });
      setCommentText('');
      fetchComments();
    } catch (err) {
      console.error("Failed to submit comment:", err);
    } finally {
      setCommentLoading(false);
    }
  }, [id, commentText, fetchComments]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  useEffect(() => {
    if (news?.status === 'approved') {
      fetchComments();
    }
  }, [news?.status, fetchComments]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!news) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
        <Text style={{ fontSize: 18, color: '#666' }}>News not found.</Text>
        <Button title="Go Back" onPress={() => router.back()} />
      </View>
    );
  }

  const isPending = news.status === 'pending';

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="black" />
        </TouchableOpacity>
      </View>

      {news.banner_url && (
        <Image source={{ uri: news.banner_url }} style={styles.bannerImage} />
      )}

      <View style={styles.contentContainer}>
        <Text style={styles.title}>{news.title}</Text>
        <Text style={styles.meta}>
          By {news.author?.fullname} • {new Date(news.created_at).toLocaleDateString()}
        </Text>

        <View style={styles.tabContainer}>
          <Pressable
            style={[styles.tab, selectedTab === 'content' && styles.activeTab]}
            onPress={() => setSelectedTab('content')}
          >
            <Text style={[styles.tabText, selectedTab === 'content' && styles.activeTabText]}>Content</Text>
          </Pressable>
          <Pressable
            style={[styles.tab, selectedTab === 'summary' && styles.activeTab]}
            onPress={() => setSelectedTab('summary')}
          >
            <Text style={[styles.tabText, selectedTab === 'summary' && styles.activeTabText]}>Summary</Text>
          </Pressable>
        </View>

        <Text style={styles.content}>{selectedTab === 'content' ? news.content ?? 'Content not available.' : news.summary ?? 'No summary available.'}</Text>

        {news.pdf_url && (
          <TouchableOpacity
            onPress={() => import('react-native').then(({ Linking }) => Linking.openURL(news.pdf_url))}
            style={styles.pdfButton}
          >
            <Text style={styles.pdfButtonText}>Open PDF Preview</Text>
          </TouchableOpacity>
        )}

        {isPending && (
          <>
            <Text style={styles.sectionTitle}>Approval Workflow</Text>
            <View style={styles.approvalContainer}>
              {approvals.map((approval, idx) => {
                const isCurrentUserTurn = approval.approver_id === currentUserId && !approval.approved_at;

                const statusIcon = approval.approved_at
                  ? (approval.note?.toLowerCase().includes('reject') || approval.note?.toLowerCase().includes('revisi')
                    ? 'close' : 'check-circle')
                  : 'hourglass-empty';

                const iconColor = statusIcon === 'check-circle' ? '#4CAF50' : statusIcon === 'close' ? '#F44336' : '#FFC107';

                return (
                  <View key={idx} style={styles.approvalRow}>
                    <MaterialIcons name={statusIcon as any} size={24} color={iconColor} />
                    <Text style={styles.approverName}>{approval.approver?.fullname || 'Unknown'}</Text>
                    {isCurrentUserTurn && (
                      <View style={styles.inlineActionButtons}>
                        <TouchableOpacity onPress={() => setModalVisible(true)} style={[styles.inlineButton, styles.rejectBtn]}>
                          <MaterialIcons name="close" size={16} color="white" />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={handleApprove} style={[styles.inlineButton, styles.approveBtn]} disabled={actionLoading}>
                          {actionLoading ? <ActivityIndicator color="white" size="small" /> : <MaterialIcons name="check" size={16} color="white" />}
                        </TouchableOpacity>
                      </View>
                    )}
                    {approval.note && <Text style={styles.approvalNote}>Note: {approval.note}</Text>}
                  </View>
                );
              })}
            </View>
          </>
        )}
      </View>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Reason for Rejection</Text>
            <TextInput
              multiline
              placeholder="Enter reason..."
              value={rejectNote}
              onChangeText={setRejectNote}
              style={styles.input}
            />
            <View style={styles.modalActions}>
              <Button title="Cancel" onPress={() => setModalVisible(false)} color="#666" />
              <Button title="Submit Rejection" onPress={handleReject} disabled={!rejectNote.trim() || actionLoading} color="#F44336" />
            </View>
          </View>
        </View>
      </Modal>

      {news.status === 'approved' && (
        <View style={styles.contentContainer}>
          <Text style={styles.sectionTitle}>Comments</Text>
          {comments.map((c, i) => (
            <View key={i} style={styles.commentBox}>
              <Text style={styles.commentAuthor}>{c.user?.fullname || 'Unknown'}:</Text>
              <Text style={styles.commentText}>{c.comment}</Text>
            </View>
          ))}
          <View style={{ marginTop: 12 }}>
            <TextInput
              placeholder="Write a comment..."
              value={commentText}
              onChangeText={setCommentText}
              style={styles.input}
            />
            <TouchableOpacity onPress={submitComment} style={styles.submitButton} disabled={commentLoading}>
              <Text style={styles.submitButtonText}>{commentLoading ? 'Posting...' : 'Submit Comment'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { padding: 15, position: 'absolute', top: 10, left: 0, zIndex: 1 },
  bannerImage: { width: '100%', height: 250 },
  contentContainer: { padding: 20 },
  title: { fontSize: 26, fontWeight: 'bold', marginBottom: 8, color: '#1A1A1A' },
  meta: { color: '#888', marginBottom: 16, fontSize: 14 },
  content: { fontSize: 16, lineHeight: 24, color: '#333' },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', marginTop: 24, marginBottom: 12, borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 16 },
  approvalContainer: { backgroundColor: '#F9F9F9', borderRadius: 8, padding: 16 },
  approvalRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#EFEFEF', flexWrap: 'wrap' },
  approverName: { flex: 1, marginLeft: 12, fontSize: 16, fontWeight: '500' },
  approvalNote: { fontStyle: 'italic', color: '#666', width: '100%', paddingLeft: 36, marginTop: 4 },
  inlineActionButtons: { flexDirection: 'row', marginLeft: 'auto' },
  inlineButton: { padding: 8, borderRadius: 20, marginLeft: 8, justifyContent: 'center', alignItems: 'center' },
  approveBtn: { backgroundColor: '#4CAF50' },
  rejectBtn: { backgroundColor: '#F44336' },
  modalOverlay: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.7)', padding: 20 },
  modalBox: { backgroundColor: 'white', padding: 20, borderRadius: 12 },
  modalTitle: { fontWeight: 'bold', fontSize: 18, marginBottom: 16 },
  input: { borderColor: '#ccc', borderWidth: 1, borderRadius: 8, padding: 12, marginBottom: 16, minHeight: 80, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 15 },
  tabContainer: { flexDirection: 'row', marginVertical: 16, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: '#ccc' },
  tab: { flex: 1, paddingVertical: 10, backgroundColor: '#f0f0f0', alignItems: 'center' },
  activeTab: { backgroundColor: '#007AFF' },
  tabText: { color: '#000', fontWeight: '600' },
  activeTabText: { color: '#fff' },
  pdfButton: { marginTop: 20, padding: 12, backgroundColor: '#007AFF', borderRadius: 8 },
  pdfButtonText: { color: 'white', textAlign: 'center', fontWeight: 'bold' },
  commentBox: { backgroundColor: '#F7F7F7', padding: 10, borderRadius: 8, marginBottom: 8 },
  commentAuthor: { fontWeight: 'bold', marginBottom: 4 },
  commentText: { color: '#333' },
  submitButton: { backgroundColor: '#007AFF', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  submitButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});
