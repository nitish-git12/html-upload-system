'use client';

import React, { useState } from 'react';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, doc, getDoc } from 'firebase/firestore';

// Initialize Firebase (replace with your config)
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export default function HTMLUploadSystem() {
  const [step, setStep] = useState(1);
  const [file, setFile] = useState<File | null>(null);
  const [base64Content, setBase64Content] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [previewContent, setPreviewContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Step 1: Handle file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type === 'text/html' || selectedFile.name.endsWith('.html')) {
        setFile(selectedFile);
        setError('');
      } else {
        setError('Please upload a valid HTML file');
        setFile(null);
      }
    }
  };

  // Step 2: Convert to base64 and upload to Firestore
  const handleUploadToFirestore = async () => {
    if (!file) {
      setError('Please select a file first');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Read file content
      const reader = new FileReader();
      
      reader.onload = async (event) => {
        const htmlContent = event.target?.result as string;
        
        // Convert to base64
        const base64 = btoa(unescape(encodeURIComponent(htmlContent)));
        setBase64Content(base64);

        // Upload to Firestore
        const docRef = await addDoc(collection(db, 'htmlFiles'), {
          fileName: file.name,
          base64Content: base64,
          uploadedAt: new Date().toISOString(),
          fileSize: file.size
        });

        setDocumentId(docRef.id);
        setStep(3);
        setLoading(false);
      };

      reader.onerror = () => {
        setError('Error reading file');
        setLoading(false);
      };

      reader.readAsText(file);
    } catch (err) {
      setError('Error uploading to Firestore: ' + (err as Error).message);
      setLoading(false);
    }
  };

  // Step 3: Preview - Decrypt base64 and render with DOM
  const handlePreview = async () => {
    if (!documentId) {
      setError('No document to preview');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Fetch from Firestore
      const docRef = doc(db, 'htmlFiles', documentId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        const base64 = data.base64Content;

        // Decrypt base64
        const decodedHTML = decodeURIComponent(escape(atob(base64)));
        setPreviewContent(decodedHTML);
        setLoading(false);
      } else {
        setError('Document not found');
        setLoading(false);
      }
    } catch (err) {
      setError('Error fetching document: ' + (err as Error).message);
      setLoading(false);
    }
  };

  // Download the HTML file
  const handleDownload = () => {
    if (!previewContent) return;

    const blob = new Blob([previewContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file?.name || 'downloaded.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Reset and re-upload
  const handleReUpload = () => {
    setStep(1);
    setFile(null);
    setBase64Content('');
    setDocumentId('');
    setPreviewContent('');
    setError('');
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>HTML File Upload System</h1>
        <div style={styles.stepIndicator}>
          <div style={{...styles.stepItem, ...(step >= 1 ? styles.stepActive : {})}}>
            Step 1: Upload
          </div>
          <div style={styles.stepArrow}>→</div>
          <div style={{...styles.stepItem, ...(step >= 2 ? styles.stepActive : {})}}>
            Step 2: Process
          </div>
          <div style={styles.stepArrow}>→</div>
          <div style={{...styles.stepItem, ...(step >= 3 ? styles.stepActive : {})}}>
            Step 3: Preview
          </div>
        </div>
      </div>

      {error && (
        <div style={styles.error}>
          ⚠️ {error}
        </div>
      )}

      {/* Step 1: Uploading Interface */}
      {step === 1 && (
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Step 1 - Uploading Interface</h2>
          <p style={styles.description}>
            Interface for uploading HTML file
            <br />
            <small>(HTML file will contain pdf format with variable and inline css)</small>
          </p>
          
          <div style={styles.uploadArea}>
            <input
              type="file"
              accept=".html,text/html"
              onChange={handleFileUpload}
              style={styles.fileInput}
              id="fileInput"
            />
            <label htmlFor="fileInput" style={styles.uploadLabel}>
              <div style={styles.uploadIcon}>📁</div>
              <div>
                {file ? (
                  <>
                    <div style={styles.fileName}>{file.name}</div>
                    <div style={styles.fileSize}>{(file.size / 1024).toFixed(2)} KB</div>
                  </>
                ) : (
                  <>
                    <div>Click to upload or drag and drop</div>
                    <div style={styles.fileHint}>HTML files only</div>
                  </>
                )}
              </div>
            </label>
          </div>

          <button
            onClick={() => setStep(2)}
            disabled={!file}
            style={{...styles.button, ...(file ? styles.buttonActive : styles.buttonDisabled)}}
          >
            Next: Process File →
          </button>
        </div>
      )}

      {/* Step 2: Uploading Mechanism */}
      {step === 2 && (
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Step 2 - Uploading Mechanism</h2>
          <p style={styles.description}>
            Convert uploaded HTML file to base64 format and punch that format in Firestore DB
          </p>

          {file && (
            <div style={styles.fileInfo}>
              <div style={styles.infoRow}>
                <strong>File Name:</strong> {file.name}
              </div>
              <div style={styles.infoRow}>
                <strong>File Size:</strong> {(file.size / 1024).toFixed(2)} KB
              </div>
              <div style={styles.infoRow}>
                <strong>File Type:</strong> {file.type || 'text/html'}
              </div>
            </div>
          )}

          <div style={styles.buttonGroup}>
            <button
              onClick={() => setStep(1)}
              style={{...styles.button, ...styles.buttonSecondary}}
            >
              ← Back
            </button>
            <button
              onClick={handleUploadToFirestore}
              disabled={loading}
              style={{...styles.button, ...styles.buttonActive}}
            >
              {loading ? 'Uploading...' : 'Upload to Firestore →'}
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Preview */}
      {step === 3 && (
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Step 3 - Preview</h2>
          <p style={styles.description}>
            User can preview / download / re-upload the uploaded HTML file by decrypting base64 format
            <br />
            <small>Do not use iframe use DOM</small>
          </p>

          {documentId && (
            <div style={styles.successBox}>
              ✅ File uploaded successfully!
              <br />
              <small>Document ID: {documentId}</small>
            </div>
          )}

          <div style={styles.buttonGroup}>
            <button
              onClick={handlePreview}
              disabled={loading || !!previewContent}
              style={{...styles.button, ...styles.buttonActive}}
            >
              {loading ? 'Loading...' : previewContent ? '✓ Previewed' : 'Preview File'}
            </button>
            <button
              onClick={handleDownload}
              disabled={!previewContent}
              style={{...styles.button, ...(previewContent ? styles.buttonActive : styles.buttonDisabled)}}
            >
              📥 Download
            </button>
            <button
              onClick={handleReUpload}
              style={{...styles.button, ...styles.buttonSecondary}}
            >
              🔄 Re-upload
            </button>
          </div>

          {previewContent && (
            <div style={styles.previewContainer}>
              <h3 style={styles.previewTitle}>Preview:</h3>
              <div 
                style={styles.previewBox}
                dangerouslySetInnerHTML={{ __html: previewContent }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    padding: '40px 20px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  },
  header: {
    textAlign: 'center' as const,
    marginBottom: '40px',
    color: '#fff'
  },
  title: {
    fontSize: '36px',
    fontWeight: 700,
    marginBottom: '30px',
    textShadow: '0 2px 4px rgba(0,0,0,0.2)'
  },
  stepIndicator: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '20px',
    flexWrap: 'wrap' as const
  },
  stepItem: {
    padding: '12px 24px',
    background: 'rgba(255,255,255,0.2)',
    borderRadius: '30px',
    fontWeight: 600,
    fontSize: '14px',
    transition: 'all 0.3s ease'
  },
  stepActive: {
    background: '#fff',
    color: '#667eea',
    boxShadow: '0 4px 15px rgba(0,0,0,0.2)'
  },
  stepArrow: {
    fontSize: '24px',
    fontWeight: 'bold'
  },
  card: {
    maxWidth: '800px',
    margin: '0 auto',
    background: '#fff',
    borderRadius: '20px',
    padding: '40px',
    boxShadow: '0 10px 40px rgba(0,0,0,0.2)'
  },
  cardTitle: {
    fontSize: '28px',
    fontWeight: 700,
    color: '#333',
    marginBottom: '10px'
  },
  description: {
    color: '#666',
    fontSize: '16px',
    marginBottom: '30px',
    lineHeight: '1.6'
  },
  uploadArea: {
    marginBottom: '30px'
  },
  fileInput: {
    display: 'none'
  },
  uploadLabel: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 20px',
    border: '3px dashed #667eea',
    borderRadius: '15px',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    background: '#f8f9ff'
  },
  uploadIcon: {
    fontSize: '48px',
    marginBottom: '15px'
  },
  fileName: {
    fontSize: '18px',
    fontWeight: 600,
    color: '#333',
    marginBottom: '5px'
  },
  fileSize: {
    fontSize: '14px',
    color: '#666'
  },
  fileHint: {
    fontSize: '14px',
    color: '#999',
    marginTop: '8px'
  },
  button: {
    padding: '14px 32px',
    fontSize: '16px',
    fontWeight: 600,
    borderRadius: '50px',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    width: '100%'
  },
  buttonActive: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: '#fff',
    boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)'
  },
  buttonSecondary: {
    background: '#f0f0f0',
    color: '#333'
  },
  buttonDisabled: {
    background: '#e0e0e0',
    color: '#999',
    cursor: 'not-allowed'
  },
  buttonGroup: {
    display: 'flex',
    gap: '15px',
    flexWrap: 'wrap' as const
  },
  fileInfo: {
    background: '#f8f9ff',
    padding: '20px',
    borderRadius: '10px',
    marginBottom: '30px'
  },
  infoRow: {
    padding: '8px 0',
    fontSize: '15px',
    color: '#333'
  },
  successBox: {
    background: '#d4edda',
    color: '#155724',
    padding: '20px',
    borderRadius: '10px',
    marginBottom: '30px',
    border: '1px solid #c3e6cb',
    fontSize: '16px',
    fontWeight: 600
  },
  error: {
    background: '#f8d7da',
    color: '#721c24',
    padding: '15px 20px',
    borderRadius: '10px',
    marginBottom: '20px',
    maxWidth: '800px',
    margin: '0 auto 20px',
    fontSize: '15px',
    fontWeight: 600
  },
  previewContainer: {
    marginTop: '30px'
  },
  previewTitle: {
    fontSize: '20px',
    fontWeight: 600,
    marginBottom: '15px',
    color: '#333'
  },
  previewBox: {
    border: '2px solid #e0e0e0',
    borderRadius: '10px',
    padding: '20px',
    background: '#fff',
    minHeight: '300px',
    maxHeight: '600px',
    overflow: 'auto'
  }
};