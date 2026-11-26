import { useEffect, useState } from 'react';
import { Upload, FileText, Trash2, Loader, Eye, EyeOff, Save } from 'lucide-react';
import { supabase } from '../../supabase-client';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { globalContentTable } from '../../pages/admin/catalogAdminHelpers';
import { SimpleEditor } from '../tiptap-templates/simple/simple-editor';
import RichTextContent from '../ui/RichTextContent';

const STORAGE_BUCKET = import.meta.env.VITE_SUPABASE_STORAGE_BUCKET || "site-media";

const LegalDocumentsManager = () => {
  const { settings, refreshLegalSettings } = useSiteSettings();
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [savingKey, setSavingKey] = useState(null);
  const [previewKey, setPreviewKey] = useState(null);
  const [contentDrafts, setContentDrafts] = useState({});

  useEffect(() => {
    if (!settings?.legal) return;
    setContentDrafts({
      privacyPolicyDocUrl: settings.legal.privacyPolicyContent || '',
      termsOfServiceDocUrl: settings.legal.termsOfServiceContent || '',
      cookiePolicyDocUrl: settings.legal.cookiePolicyContent || '',
    });
  }, [settings?.legal]);

  const documents = [
    { 
      key: 'privacyPolicyDocUrl', 
      name: 'Privacy Policy', 
      label: 'Privacy Policy Document',
      dbField: 'legal_privacy_policy_doc_url',
      contentDbField: 'legal_privacy_policy_content',
    },
    { 
      key: 'termsOfServiceDocUrl', 
      name: 'Terms of Service', 
      label: 'Terms of Service Document',
      dbField: 'legal_terms_of_service_doc_url',
      contentDbField: 'legal_terms_of_service_content',
    },
    { 
      key: 'cookiePolicyDocUrl', 
      name: 'Cookie Policy', 
      label: 'Cookie Policy Document',
      dbField: 'legal_cookie_policy_doc_url',
      contentDbField: 'legal_cookie_policy_content',
    },
  ];

  const handleSaveContent = async (doc) => {
    setSavingKey(doc.key);
    try {
      const { error } = await supabase.from(globalContentTable).upsert({
        id: 1,
        [doc.contentDbField]: contentDrafts[doc.key] || '',
      });
      if (error) throw error;
      await refreshLegalSettings?.();
      alert(`${doc.name} content saved successfully.`);
    } catch (error) {
      console.error('Legal content save error:', error);
      alert(`Unable to save ${doc.name} content: ${error.message}`);
    } finally {
      setSavingKey(null);
    }
  };

  const handleFileUpload = async (e, docKey, dbField) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(file.type)) {
      alert('Only PDF and Word documents are allowed');
      return;
    }

    setUploading(true);
    try {
      // Upload to Supabase storage in legal/ subfolder
      const fileName = `legal/${docKey}-${Date.now()}.${file.name.split('.').pop()}`;
      const { data, error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: publicUrlData } = supabase.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(data.path);

      const publicUrl = publicUrlData.publicUrl;

      // Update database - check if record exists and if user has permission
      let globalContent = null;
      const { data: fetchedContent, error: fetchError } = await supabase
        .from(globalContentTable)
        .select('id')
        .limit(1)
        .maybeSingle();

      if (fetchError && fetchError.code !== 'PGRST116') {
        throw fetchError;
      }

      globalContent = fetchedContent;

      const updateData = {
        [dbField]: publicUrl,
      };

      if (globalContent?.id) {
        const { error: updateError } = await supabase
          .from(globalContentTable)
          .update(updateData)
          .eq('id', globalContent.id);

        if (updateError) {
          if (updateError.code === 'PGRST301' || updateError.message.includes('row-level security')) {
            throw new Error('Permission denied: You do not have permission to update global content. Contact your administrator to check RLS policies.');
          }
          throw updateError;
        }
      } else {
        const { error: insertError } = await supabase
          .from(globalContentTable)
          .insert([updateData]);

        if (insertError) {
          if (insertError.code === 'PGRST301' || insertError.message.includes('row-level security')) {
            throw new Error('Permission denied: You do not have permission to create global content. Contact your administrator to check RLS policies.');
          }
          throw insertError;
        }
      }

      // Refresh settings - wait a moment for database to settle
      await new Promise(resolve => setTimeout(resolve, 500));
      if (refreshLegalSettings) {
        await refreshLegalSettings();
      }

      alert(`${documents.find(d => d.key === docKey)?.name} uploaded successfully! Please refresh the page to see the updated document.`);
    } catch (error) {
      console.error('Upload error:', error);
      alert(`Error uploading document: ${error.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (dbField, docName) => {
    if (!confirm(`Delete ${docName}?`)) return;

    setLoading(true);
    try {
      const { data: globalContent } = await supabase
        .from(globalContentTable)
        .select('*')
        .single();

      if (globalContent?.id) {
        const { error: updateError } = await supabase
          .from(globalContentTable)
          .update({ [dbField]: null })
          .eq('id', globalContent.id);

        if (updateError) throw updateError;

        if (refreshLegalSettings) {
          await refreshLegalSettings();
        }
        alert(`${docName} deleted successfully!`);
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert(`Error deleting document: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-[var(--site-text)] mb-4">Legal Documents</h3>
        <p className="text-sm text-[var(--site-text-muted)] mb-6">Upload PDF or Word documents for Privacy Policy, Terms of Service, and Cookie Policy. If uploaded, these documents will replace the default text content.</p>
      </div>

      <div className="grid gap-6">
        {documents.map((doc) => {
          const currentUrl = settings?.legal?.[doc.key];
          return (
            <div key={doc.key} className="rounded-lg border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-[var(--site-brand-primary-text)]" />
                  <div>
                    <h4 className="font-semibold text-[var(--site-text)]">{doc.label}</h4>
                    <p className="text-xs text-[var(--site-text-muted)]">PDF or Word document (max 10MB)</p>
                  </div>
                </div>
              </div>

              {currentUrl ? (
                <div className="mb-4 flex items-center justify-between rounded-lg bg-[var(--site-surface)]/5 p-3 border border-[var(--site-border)]">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-[var(--site-brand-primary-text)]" />
                    <span className="text-sm text-[var(--site-text-muted)] truncate">{currentUrl.split('/').pop()}</span>
                  </div>
                  <a
                    href={currentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-[var(--site-brand-primary-text)] hover:text-[var(--site-brand-accent-text)] underline"
                  >
                    View
                  </a>
                </div>
              ) : null}

              <div className="flex gap-3">
                <label className="flex-1 flex items-center justify-center gap-2 cursor-pointer rounded-lg border border-dashed border-[var(--site-border)] bg-[var(--site-surface)]/5 p-3 hover:bg-[var(--site-surface)]/10 transition">
                  {uploading ? (
                    <>
                      <Loader className="h-4 w-4 animate-spin text-[var(--site-brand-primary-text)]" />
                      <span className="text-sm text-[var(--site-text-muted)]">Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 text-[var(--site-brand-primary-text)]" />
                      <span className="text-sm text-[var(--site-text-muted)]">Choose file</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => handleFileUpload(e, doc.key, doc.dbField)}
                    disabled={uploading || loading}
                    className="hidden"
                  />
                </label>

                {currentUrl && (
                  <button
                    onClick={() => handleDelete(doc.dbField, doc.name)}
                    disabled={loading || uploading}
                    title="Delete this document"
                    className="px-3 rounded-lg border border-[var(--site-brand-accent)]/30 hover:border-[var(--site-brand-accent)]/60 bg-[var(--site-brand-accent)]/5 hover:bg-[var(--site-brand-accent)]/15 text-[var(--site-brand-accent-text)] hover:text-[var(--site-brand-accent-text)] transition disabled:opacity-50 flex items-center gap-2"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="text-sm">Delete</span>
                  </button>
                )}
              </div>

              <div className="mt-6 space-y-3 border-t border-[var(--site-border)] pt-5">
                <div>
                  <h5 className="font-semibold text-[var(--site-text)]">Or write the policy here</h5>
                  <p className="mt-1 text-xs text-[var(--site-text-muted)]">Use the rich text toolbar for formatting, links, and media. Uploaded documents remain available as a separate option.</p>
                </div>
                <div className="legal-policy-editor">
                  <SimpleEditor
                    value={contentDrafts[doc.key] || ''}
                    onChange={(value) => setContentDrafts((current) => ({ ...current, [doc.key]: value }))}
                    placeholder={`Write your ${doc.name.toLowerCase()}...`}
                    minHeightClass="min-h-[14rem]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button type="button" onClick={() => handleSaveContent(doc)} disabled={savingKey === doc.key || uploading} className="inline-flex items-center gap-2 rounded-xl bg-[var(--site-brand-primary)] px-4 py-2 text-sm font-semibold text-[var(--site-on-primary)] disabled:opacity-50">
                    {savingKey === doc.key ? <Loader className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    Save text
                  </button>
                  <button type="button" onClick={() => setPreviewKey((current) => current === doc.key ? null : doc.key)} className="inline-flex items-center gap-2 rounded-xl border border-[var(--site-border)] px-4 py-2 text-sm font-semibold text-[var(--site-text)]">
                    {previewKey === doc.key ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    {previewKey === doc.key ? 'Hide preview' : 'Preview text'}
                  </button>
                </div>
                {previewKey === doc.key ? (
                  <div className="rounded-xl border border-[var(--site-border)] bg-[var(--site-background)] p-5 text-[var(--site-text)]">
                    <RichTextContent value={contentDrafts[doc.key]} />
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};

export default LegalDocumentsManager;
