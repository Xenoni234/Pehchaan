import { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import { Icon, Badge, SectionHead } from "../../components/AppUI"
import { WorkerContextType } from "../../layouts/WorkerLayout"
import { documentService, DocumentResponse } from "../../data/services/documentService"

const DOC_LABEL: Record<string, string> = {
  IDENTITY_PROOF: 'Identity proof',
  ADDRESS_PROOF: 'Address proof',
  SKILL_CERTIFICATE: 'Skill certificate',
  OTHER: 'Other document',
}

export default function MyDocuments() {
  const { setModal, notify } = useOutletContext<WorkerContextType>()
  const [docs, setDocs] = useState<DocumentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [docType, setDocType] = useState('IDENTITY_PROOF')

  const loadDocs = () => {
    setLoading(true)
    documentService.getMyDocuments()
      .then(res => {
        setDocs(res.documents)
        setLoading(false)
      })
      .catch(err => {
        console.error("Failed to load documents", err)
        setError("Could not load your documents. Please try again later.")
        setLoading(false)
      })
  }

  useEffect(() => {
    loadDocs()
  }, [])

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 10 * 1024 * 1024) {
      notify("File is too large (max 10MB)")
      return
    }

    setUploading(true)
    try {
      await documentService.uploadDocument(file, docType)
      notify("Document uploaded successfully")
      loadDocs()
    } catch (err) {
      console.error("Upload failed", err)
      notify(`Upload failed: ${(err as Error).message}`)
    } finally {
      setUploading(false)
      // reset file input
      e.target.value = ''
    }
  }

  const handleView = async (docId: string, type: string) => {
    // Open the tab synchronously (inside the click) so popup blockers allow it, then point it at the signed URL.
    const tab = window.open('', '_blank')
    try {
      const res = await documentService.getAccessUrl(docId)
      if (tab) tab.location.href = res.url
      else window.location.href = res.url
    } catch (err) {
      tab?.close()
      notify(`Couldn't open ${DOC_LABEL[type] ?? 'the document'}: ${(err as Error).message}`)
    }
  }

  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">MY WORKER WORKSPACE</span>
          <h1>My documents</h1>
          <p>Your important documents, together in one safe place.</p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end' }}>
          <select 
            value={docType} 
            onChange={e => setDocType(e.target.value)}
            disabled={uploading}
            style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
          >
            <option value="IDENTITY_PROOF">Identity Proof</option>
            <option value="ADDRESS_PROOF">Address Proof</option>
            <option value="SKILL_CERTIFICATE">Skill Certificate</option>
            <option value="OTHER">Other</option>
          </select>
          <label className="primary-button upload-button" style={{ opacity: uploading ? 0.5 : 1, cursor: uploading ? 'wait' : 'pointer' }}>
            <Icon name="plus" size={17} /> {uploading ? 'Uploading...' : 'Upload document'}
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              disabled={uploading}
              onChange={handleUpload}
            />
          </label>
        </div>
      </div>
      
      <section className="panel">
        <SectionHead title="Your document vault" />
        
        {loading ? (
          <div className="state-message">
            <p>Loading your documents...</p>
          </div>
        ) : error ? (
          <div className="state-message error">
            <Icon name="help" size={24} />
            <p>{error}</p>
          </div>
        ) : docs.length === 0 ? (
          <div className="state-message">
            <Icon name="document" size={24} />
            <p>No documents found.</p>
          </div>
        ) : (
          docs.map((doc: DocumentResponse) => {
            const isVerified = doc.verificationStatus === 'VERIFIED';
            const isRejected = doc.verificationStatus === 'REJECTED';
            const isActionReq = doc.verificationStatus === 'ACTION_REQUIRED';
            
            const dateStr = new Date(doc.uploadedAt).toLocaleDateString('en-GB', {
              day: '2-digit', month: 'short', year: 'numeric'
            });

            return (
              <div className="record-item" key={doc.id}>
                <span className={`stat-icon ${isVerified ? 'green' : isRejected ? 'red' : isActionReq ? 'orange' : 'blue'}`}>
                  <Icon name="document" />
                </span>
                <div>
                  <h3>{DOC_LABEL[doc.documentType] ?? doc.documentType}</h3>
                  <p>
                    {isVerified ? `Verified document · Added ${dateStr}` : `Added ${dateStr} · ${doc.verificationStatus}`}
                  </p>
                </div>
                {isVerified ? (
                  <Badge>Verified</Badge>
                ) : isRejected ? (
                  <Badge destructive>Rejected</Badge>
                ) : isActionReq ? (
                  <Badge warning>Action needed</Badge>
                ) : (
                  <Badge neutral>In review</Badge>
                )}
                <button
                  className="icon-button"
                  aria-label={`View ${DOC_LABEL[doc.documentType] ?? doc.documentType}`}
                  onClick={() => handleView(doc.id, doc.documentType)}
                >
                  View
                </button>
              </div>
            )
          })
        )}
        
        <div className="secure-note">
          <Icon name="shield" size={16} /> Only you and authorised
          administrators can access your documents.
        </div>
      </section>
    </>
  )
}
