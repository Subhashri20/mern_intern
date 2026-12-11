import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { FileText, Loader2, Send, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  askPdfQuestion,
  deletePdfDocument,
  getPdfChatHistory,
  getPdfDocuments,
  uploadPdf,
} from '@/services/pdfApi';

const MAX_PDF_SIZE_MB = 10;

const getErrorMessage = (error, fallback) => {
  if (!error?.response) {
    return 'Unable to reach the server (network error, CORS blocked, or backend is waking up/redeploying). Please try again.';
  }

  const status = error.response.status;
  const serverMessage = error.response.data?.message || error.response.data?.msg;

  if (status === 401) {
    return 'Please log in to upload and chat with your PDFs.';
  }
  if (status === 403) {
    return serverMessage || 'You do not have permission to access this PDF.';
  }
  if (status === 404) {
    return serverMessage || 'Requested PDF or API endpoint was not found on the server.';
  }
  if (status === 429) {
    return serverMessage || 'Too many requests. Please wait a minute and try again.';
  }
  if (status === 503) {
    return serverMessage || 'Database or AI service is temporarily unavailable.';
  }
  if (status >= 500) {
    return serverMessage || 'Server error while processing your request.';
  }

  return serverMessage || error.message || fallback;
};

const PdfChat = () => {
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState({ type: '', text: '' });

  const [loadingDocs, setLoadingDocs] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [asking, setAsking] = useState(false);
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [chatError, setChatError] = useState('');

  const selectedDoc = documents.find((doc) => doc._id === selectedDocId) || null;

  useEffect(() => {
    let active = true;
    const loadDocuments = async () => {
      try {
        const data = await getPdfDocuments();
        if (!active) return;
        const docs = data.documents || [];
        setDocuments(docs);
        if (docs.length > 0) {
          setSelectedDocId(docs[0]._id);
        }
      } catch (error) {
        if (active) {
          setUploadStatus({
            type: 'error',
            text: getErrorMessage(error, 'Failed to load uploaded PDFs.'),
          });
        }
      } finally {
        if (active) {
          setLoadingDocs(false);
        }
      }
    };

    loadDocuments();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedDocId) {
      return;
    }

    let active = true;
    const loadHistory = async () => {
      setLoadingHistory(true);
      setChatError('');
      try {
        const data = await getPdfChatHistory(selectedDocId);
        if (active) {
          setMessages(data.messages || []);
        }
      } catch (error) {
        if (active) {
          setChatError(getErrorMessage(error, 'Failed to load chat history.'));
        }
      } finally {
        if (active) {
          setLoadingHistory(false);
        }
      }
    };

    loadHistory();
    return () => {
      active = false;
    };
  }, [selectedDocId]);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    setUploadStatus({ type: '', text: '' });
    setUploadProgress(0);

    if (!file) {
      setSelectedFile(null);
      return;
    }

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setSelectedFile(null);
      setUploadStatus({ type: 'error', text: 'Please select a valid .pdf file.' });
      return;
    }

    if (file.size > MAX_PDF_SIZE_MB * 1024 * 1024) {
      setSelectedFile(null);
      setUploadStatus({
        type: 'error',
        text: `File size exceeds the ${MAX_PDF_SIZE_MB}MB limit.`,
      });
      return;
    }

    setSelectedFile(file);
  };

  const handleUpload = async (event) => {
    event.preventDefault();
    if (!selectedFile) {
      setUploadStatus({ type: 'error', text: 'Please choose a PDF file first.' });
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setUploadStatus({ type: '', text: '' });

    try {
      const data = await uploadPdf(selectedFile, (progressEvent) => {
        if (progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percent);
        }
      });

      const uploadedDoc = data.document;
      setDocuments((prev) => [uploadedDoc, ...prev]);
      setSelectedDocId(uploadedDoc._id);
      setSelectedFile(null);
      setUploadProgress(100);
      setUploadStatus({
        type: 'success',
        text: `"${uploadedDoc.originalFilename}" uploaded and indexed (${uploadedDoc.pageCount} pages, ${uploadedDoc.chunkCount} chunks).`,
      });
    } catch (error) {
      setUploadStatus({
        type: 'error',
        text: getErrorMessage(error, 'PDF upload failed. Please try again.'),
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDocument = async (docId) => {
    setUploadStatus({ type: '', text: '' });
    try {
      await deletePdfDocument(docId);
      const remaining = documents.filter((doc) => doc._id !== docId);
      setDocuments(remaining);
      if (selectedDocId === docId) {
        setSelectedDocId(remaining[0]?._id || '');
        setMessages([]);
      }
      setUploadStatus({ type: 'success', text: 'PDF deleted successfully.' });
    } catch (error) {
      setUploadStatus({
        type: 'error',
        text: getErrorMessage(error, 'Failed to delete PDF.'),
      });
    }
  };

  const handleAskQuestion = async (event) => {
    event.preventDefault();
    const trimmed = question.trim();
    if (!selectedDocId || !trimmed || asking) return;

    const optimisticUserMsg = {
      _id: `temp-${Date.now()}`,
      role: 'user',
      content: trimmed,
      sources: [],
    };

    setMessages((prev) => [...prev, optimisticUserMsg]);
    setQuestion('');
    setChatError('');
    setAsking(true);

    try {
      const data = await askPdfQuestion(selectedDocId, trimmed);
      const assistantMsg = {
        _id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.answer,
        sources: data.sources || [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (error) {
      setChatError(getErrorMessage(error, 'Failed to get an answer from the AI.'));
    } finally {
      setAsking(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">AI PDF Chatbot</h1>
        <p className="text-sm text-gray-600">
          Upload a PDF document and ask questions grounded in its content with page citations.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column: Upload & Document List */}
        <div className="space-y-4 lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Upload PDF</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpload} className="space-y-3">
                <Input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleFileChange}
                  disabled={uploading}
                  aria-label="Choose PDF file"
                />

                {uploading && (
                  <div className="space-y-1">
                    <div className="h-2 w-full overflow-hidden rounded bg-gray-200">
                      <div
                        className="h-full bg-gray-900 transition-all"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-600">
                      {uploadProgress < 100
                        ? `Uploading... ${uploadProgress}%`
                        : 'Extracting text & generating embeddings...'}
                    </p>
                  </div>
                )}

                {uploadStatus.text && (
                  <p
                    role="alert"
                    className={`rounded-md p-2 text-xs ${
                      uploadStatus.type === 'error'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-green-50 text-green-700'
                    }`}
                  >
                    {uploadStatus.text}
                  </p>
                )}

                <Button type="submit" disabled={uploading || !selectedFile} className="w-full">
                  {uploading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing PDF...
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" />
                      Upload &amp; Index PDF
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Your Uploaded PDFs</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {loadingDocs ? (
                <p className="text-sm text-gray-500">Loading documents...</p>
              ) : documents.length === 0 ? (
                <p className="text-sm text-gray-500">No PDFs uploaded yet.</p>
              ) : (
                <ul className="space-y-2">
                  {documents.map((doc) => {
                    const isSelected = doc._id === selectedDocId;
                    return (
                      <li
                        key={doc._id}
                        className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 transition ${
                          isSelected ? 'border-gray-900 bg-gray-50' : 'border-gray-200'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedDocId(doc._id)}
                          className="flex min-w-0 flex-1 items-start gap-2 text-left"
                        >
                          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-gray-700" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{doc.originalFilename}</p>
                            <p className="text-xs text-gray-500">
                              {doc.pageCount} pages · {doc.chunkCount} chunks
                            </p>
                          </div>
                        </button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteDocument(doc._id)}
                          aria-label={`Delete ${doc.originalFilename}`}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Chat Interface */}
        <Card className="flex flex-col lg:col-span-2">
          <CardHeader className="border-b">
            <CardTitle className="text-lg">
              {selectedDoc ? `Chatting with: ${selectedDoc.originalFilename}` : 'Select a PDF to Chat'}
            </CardTitle>
          </CardHeader>

          <CardContent className="flex flex-1 flex-col justify-between space-y-4 pt-4">
            <div className="h-96 space-y-4 overflow-y-auto pr-1">
              {!selectedDoc ? (
                <p className="text-sm text-gray-500">
                  Upload a PDF or select one from the list to start asking questions.
                </p>
              ) : loadingHistory ? (
                <p className="text-sm text-gray-500">Loading chat history...</p>
              ) : messages.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No questions asked yet. Ask anything about "{selectedDoc.originalFilename}".
                </p>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg._id}
                    className={`rounded-lg p-3 text-sm ${
                      msg.role === 'user'
                        ? 'ml-auto max-w-[85%] bg-gray-900 text-white'
                        : 'mr-auto max-w-[92%] border bg-gray-50 text-gray-900'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <div className="space-y-3">
                        <div className="prose prose-sm max-w-none">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                        </div>

                        {msg.sources && msg.sources.length > 0 && (
                          <div className="border-t pt-2">
                            <p className="mb-1.5 text-xs font-semibold text-gray-700">
                              Sources ({msg.sources[0].pdfFilename}):
                            </p>
                            <div className="space-y-1.5">
                              {msg.sources.map((src, idx) => (
                                <div
                                  key={`${msg._id}-src-${idx}`}
                                  className="rounded border bg-white p-2 text-xs text-gray-700"
                                >
                                  <div className="mb-1 flex items-center justify-between font-medium text-gray-900">
                                    <span>
                                      {src.pdfFilename} — Page {src.pageNumber}
                                    </span>
                                    {typeof src.score === 'number' && src.score > 0 && (
                                      <span className="text-gray-500">
                                        Score: {src.score.toFixed(2)}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-gray-600">{src.excerpt}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}

              {asking && (
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Searching PDF and generating answer...
                </div>
              )}
            </div>

            {chatError && (
              <p role="alert" className="rounded-md bg-red-50 p-2 text-xs text-red-700">
                {chatError}
              </p>
            )}

            <form onSubmit={handleAskQuestion} className="flex gap-2 border-t pt-3">
              <Input
                type="text"
                placeholder={
                  selectedDoc
                    ? `Ask a question about ${selectedDoc.originalFilename}...`
                    : 'Select a PDF first...'
                }
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                disabled={!selectedDoc || asking}
                aria-label="Ask a question about the selected PDF"
              />
              <Button type="submit" disabled={!selectedDoc || asking || !question.trim()}>
                <Send className="mr-1.5 h-4 w-4" />
                Send
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
};

export default PdfChat;
