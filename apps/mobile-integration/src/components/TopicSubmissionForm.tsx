import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { submitTopic } from '../services/api';

interface TopicSubmissionFormProps {
  onSubmitted?: (postId: string) => void;
}

export const TopicSubmissionForm: React.FC<TopicSubmissionFormProps> = ({ onSubmitted }) => {
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  const validate = () => {
    if (!topic.trim()) {
      setError('Topic is required.');
      return false;
    }
    if (topic.length > 200) {
      setError('Topic must be under 200 characters.');
      return false;
    }
    return true;
  };

  const handleSubmission = async (confirmDuplicate = false) => {
    if (!validate()) return;
    setLoading(true);
    setError(null);
    setDuplicateWarning(null);
    try {
      const result = await submitTopic(topic, confirmDuplicate);
      setTopic('');
      if (onSubmitted && result.id) {
        onSubmitted(result.id);
      }
    } catch (err: any) {
      if (err.response?.status === 409) {
        setDuplicateWarning(err.response.data.message || 'Duplicate topic found. Proceed?');
      } else {
        setError(err.response?.data?.message || 'An error occurred while submitting the topic.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Submit New Topic</Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Educational Topic</Text>
        <TextInput
          style={styles.input}
          value={topic}
          onChangeText={setTopic}
          placeholder="e.g., Black Holes, Photosynthesis"
          placeholderTextColor="#6B7280"
          editable={!loading}
          returnKeyType="done"
          onSubmitEditing={() => handleSubmission(false)}
          multiline={false}
        />
      </View>

      {!!error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <TouchableOpacity
        style={[styles.submitBtn, (loading || !!duplicateWarning) && styles.btnDisabled]}
        onPress={() => handleSubmission(false)}
        disabled={loading || !!duplicateWarning}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitBtnText}>✨ Generate Content</Text>
        )}
      </TouchableOpacity>

      {!!duplicateWarning && (
        <View style={styles.warningBox}>
          <Text style={styles.warningText}>{duplicateWarning}</Text>
          <View style={styles.warningActions}>
            <TouchableOpacity
              style={styles.proceedBtn}
              onPress={() => handleSubmission(true)}
            >
              <Text style={styles.proceedBtnText}>Proceed Anyway</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setDuplicateWarning(null)}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1A1A2E',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: '#2D2D4E',
    gap: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
    color: '#D1D5DB',
  },
  input: {
    borderWidth: 1,
    borderColor: '#2D2D4E',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    color: '#FFFFFF',
    backgroundColor: '#0F0F1A',
  },
  errorBox: {
    backgroundColor: '#2D1B1B',
    borderWidth: 1,
    borderColor: '#EF4444',
    borderRadius: 10,
    padding: 12,
  },
  errorText: {
    color: '#FCA5A5',
    fontSize: 13,
  },
  submitBtn: {
    backgroundColor: '#6366F1',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnDisabled: {
    opacity: 0.5,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  warningBox: {
    backgroundColor: '#2D2510',
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: 12,
    padding: 14,
    gap: 12,
  },
  warningText: {
    color: '#FCD34D',
    fontSize: 13,
  },
  warningActions: {
    flexDirection: 'row',
    gap: 10,
  },
  proceedBtn: {
    backgroundColor: '#D97706',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  proceedBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  cancelBtn: {
    backgroundColor: '#374151',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  cancelBtnText: {
    color: '#D1D5DB',
    fontSize: 13,
    fontWeight: '600',
  },
});
