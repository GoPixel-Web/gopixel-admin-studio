import React, { useState } from 'react';
import { CustomPostType, CustomTaxonomy, FieldGroup, OptionsPage, CustomField } from '../../types';
import { Database, FolderTree, Layers, Sliders, Plus, Trash2, CheckCircle2, Box } from 'lucide-react';

interface CptFieldsModuleProps {
  postTypes: CustomPostType[];
  taxonomies: CustomTaxonomy[];
  fieldGroups: FieldGroup[];
  optionsPages: OptionsPage[];
  onUpdatePostTypes: (items: CustomPostType[]) => void;
  onUpdateTaxonomies: (items: CustomTaxonomy[]) => void;
  onUpdateFieldGroups: (items: FieldGroup[]) => void;
  onUpdateOptionsPages: (items: OptionsPage[]) => void;
}

export const CptFieldsModule: React.FC<CptFieldsModuleProps> = ({
  postTypes,
  taxonomies,
  fieldGroups,
  optionsPages,
  onUpdatePostTypes,
  onUpdateTaxonomies,
  onUpdateFieldGroups,
  onUpdateOptionsPages,
}) => {
  const [activeTab, setActiveTab] = useState<'cpt' | 'tax' | 'fields' | 'options'>('cpt');

  // CPT handler
  const handleAddCpt = () => {
    const newCpt: CustomPostType = {
      id: 'cpt-' + Date.now(),
      slug: 'case-study',
      singular: 'Case Study',
      plural: 'Case Studies',
      icon: 'format-gallery',
      description: 'Customer success stories and project showcases.',
      isPublic: true,
      hasArchive: true,
      showInRest: true,
      hierarchical: false,
      menuPosition: 25,
      supports: ['title', 'editor', 'thumbnail', 'excerpt', 'custom-fields'],
      taxonomies: [],
    };
    onUpdatePostTypes([...postTypes, newCpt]);
  };

  const handleRemoveCpt = (id: string) => {
    const targetCpt = postTypes.find(c => c.id === id);
    const targetSlug = targetCpt ? targetCpt.slug : '';
    onUpdatePostTypes(postTypes.filter(c => c.id !== id));
    if (targetSlug) {
      if (taxonomies && onUpdateTaxonomies) {
        onUpdateTaxonomies(
          taxonomies.map(t => ({
            ...t,
            postTypes: (t.postTypes || []).filter(s => s !== targetSlug),
          }))
        );
      }
      if (fieldGroups && onUpdateFieldGroups) {
        onUpdateFieldGroups(
          fieldGroups.map(fg => ({
            ...fg,
            locationPostTypes: (fg.locationPostTypes || []).filter(s => s !== targetSlug),
          }))
        );
      }
    }
  };

  // Taxonomy handler
  const handleAddTax = () => {
    const newTax: CustomTaxonomy = {
      id: 'tax-' + Date.now(),
      slug: 'industry',
      singular: 'Industry',
      plural: 'Industries',
      hierarchical: true,
      postTypes: postTypes.length > 0 ? [postTypes[0].slug] : ['post'],
      showInRest: true,
    };
    onUpdateTaxonomies([...taxonomies, newTax]);
  };

  const handleRemoveTax = (id: string) => {
    onUpdateTaxonomies(taxonomies.filter(t => t.id !== id));
  };

  // Field group handler
  const handleAddFieldGroup = () => {
    const newFg: FieldGroup = {
      id: 'fg-' + Date.now(),
      title: 'Additional Specifications',
      locationPostTypes: postTypes.length > 0 ? [postTypes[0].slug] : ['post'],
      locationOptionsPages: [],
      integrations: {
        bricks: true,
        breakdance: true,
        oxygen: true,
        elementor: true,
        wpml: true,
        translatePress: true,
      },
      fields: [
        {
          id: 'field-' + Date.now(),
          name: 'project_client',
          label: 'Client Name',
          type: 'text',
          required: true,
          defaultValue: '',
        },
      ],
    };
    onUpdateFieldGroups([...fieldGroups, newFg]);
  };

  const handleAddFieldToGroup = (groupId: string) => {
    const updated = fieldGroups.map(fg => {
      if (fg.id !== groupId) return fg;
      const newField: CustomField = {
        id: 'field-' + Date.now(),
        name: 'custom_field_' + (fg.fields.length + 1),
        label: 'New Field ' + (fg.fields.length + 1),
        type: 'text',
        required: false,
        defaultValue: '',
      };
      return { ...fg, fields: [...fg.fields, newField] };
    });
    onUpdateFieldGroups(updated);
  };

  const handleRemoveFieldFromGroup = (groupId: string, fieldId: string) => {
    const updated = fieldGroups.map(fg => {
      if (fg.id !== groupId) return fg;
      return { ...fg, fields: fg.fields.filter(f => f.id !== fieldId) };
    });
    onUpdateFieldGroups(updated);
  };

  // Options page handler
  const handleAddOptionsPage = () => {
    const newOpt: OptionsPage = {
      id: 'opt-' + Date.now(),
      menuTitle: 'Theme Config',
      pageTitle: 'Global Theme Configuration',
      slug: 'theme-global-settings',
      icon: 'admin-settings',
      capability: 'manage_options',
    };
    onUpdateOptionsPages([...optionsPages, newOpt]);
  };

  const handleRemoveOptionsPage = (id: string) => {
    const target = optionsPages.find(o => o.id === id);
    onUpdateOptionsPages(optionsPages.filter(o => o.id !== id));
    if (target) {
      onUpdateFieldGroups(
        fieldGroups.map(fg => ({
          ...fg,
          locationOptionsPages: (fg.locationOptionsPages || []).filter(s => s !== target.slug),
        }))
      );
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Sub tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-slate-900/70 border border-white/10 w-fit">
        <button
          onClick={() => setActiveTab('cpt')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'cpt'
              ? 'bg-violet-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Database className="w-4 h-4" /> Custom Post Types ({postTypes.length})
        </button>
        <button
          onClick={() => setActiveTab('tax')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'tax'
              ? 'bg-violet-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <FolderTree className="w-4 h-4" /> Taxonomies ({taxonomies.length})
        </button>
        <button
          onClick={() => setActiveTab('fields')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'fields'
              ? 'bg-violet-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Layers className="w-4 h-4" /> Custom Fields & ACF Pro Alt ({fieldGroups.length})
        </button>
        <button
          onClick={() => setActiveTab('options')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'options'
              ? 'bg-violet-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Sliders className="w-4 h-4" /> Global Options Pages ({optionsPages.length})
        </button>
      </div>

      {/* 1. Custom Post Types */}
      {activeTab === 'cpt' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Registered Custom Post Types</h3>
              <p className="text-xs text-slate-400">Alternative to ACF / CPT UI / Pods / Toolset</p>
            </div>
            <button
              onClick={handleAddCpt}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shadow-md transition-all"
            >
              <Plus className="w-4 h-4" /> Add Post Type
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {postTypes.map((cpt, idx) => (
              <div
                key={cpt.id}
                className="p-5 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-violet-500/20 text-violet-300 flex items-center justify-center font-mono font-bold text-xs">
                      #{idx + 1}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{cpt.plural}</h4>
                      <span className="text-[11px] font-mono text-slate-400">slug: {cpt.slug}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveCpt(cpt.id)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-300 hover:text-white bg-rose-500/15 hover:bg-rose-600 border border-rose-500/30 transition-all cursor-pointer"
                    title="Delete this custom post type"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 mb-1 block">Post Type Slug</label>
                    <input
                      type="text"
                      value={cpt.slug}
                      onChange={e => {
                        const updated = [...postTypes];
                        updated[idx].slug = e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '');
                        onUpdatePostTypes(updated);
                      }}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-800/80 border border-white/10 text-xs font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 mb-1 block">Singular Label</label>
                    <input
                      type="text"
                      value={cpt.singular}
                      onChange={e => {
                        const updated = [...postTypes];
                        updated[idx].singular = e.target.value;
                        onUpdatePostTypes(updated);
                      }}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-800/80 border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 mb-1 block">Plural Label</label>
                    <input
                      type="text"
                      value={cpt.plural}
                      onChange={e => {
                        const updated = [...postTypes];
                        updated[idx].plural = e.target.value;
                        onUpdatePostTypes(updated);
                      }}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-800/80 border border-white/10 text-xs text-white"
                    />
                  </div>
                </div>

                {/* Features toggles */}
                <div className="flex flex-wrap gap-4 pt-2 text-xs">
                  <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cpt.isPublic}
                      onChange={e => {
                        const updated = [...postTypes];
                        updated[idx].isPublic = e.target.checked;
                        onUpdatePostTypes(updated);
                      }}
                      className="rounded accent-violet-500"
                    />
                    Public
                  </label>
                  <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cpt.hasArchive}
                      onChange={e => {
                        const updated = [...postTypes];
                        updated[idx].hasArchive = e.target.checked;
                        onUpdatePostTypes(updated);
                      }}
                      className="rounded accent-violet-500"
                    />
                    Has Archive
                  </label>
                  <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cpt.showInRest}
                      onChange={e => {
                        const updated = [...postTypes];
                        updated[idx].showInRest = e.target.checked;
                        onUpdatePostTypes(updated);
                      }}
                      className="rounded accent-violet-500"
                    />
                    Show in REST (Block Editor)
                  </label>
                  <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cpt.hierarchical}
                      onChange={e => {
                        const updated = [...postTypes];
                        updated[idx].hierarchical = e.target.checked;
                        onUpdatePostTypes(updated);
                      }}
                      className="rounded accent-violet-500"
                    />
                    Hierarchical (Page-like)
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Custom Taxonomies */}
      {activeTab === 'tax' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Custom Taxonomies</h3>
              <p className="text-xs text-slate-400">Hierarchical categories and non-hierarchical tags for CPTs</p>
            </div>
            <button
              onClick={handleAddTax}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shadow-md transition-all"
            >
              <Plus className="w-4 h-4" /> Add Taxonomy
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {taxonomies.map((tax, idx) => (
              <div
                key={tax.id}
                className="p-5 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-300 flex items-center justify-center font-mono font-bold text-xs">
                      #{idx + 1}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{tax.plural}</h4>
                      <span className="text-[11px] font-mono text-slate-400">slug: {tax.slug}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveTax(tax.id)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-300 hover:text-white bg-rose-500/15 hover:bg-rose-600 border border-rose-500/30 transition-all cursor-pointer"
                    title="Delete this taxonomy"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 mb-1 block">Slug</label>
                    <input
                      type="text"
                      value={tax.slug}
                      onChange={e => {
                        const updated = [...taxonomies];
                        updated[idx].slug = e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '');
                        onUpdateTaxonomies(updated);
                      }}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-800/80 border border-white/10 text-xs font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 mb-1 block">Singular</label>
                    <input
                      type="text"
                      value={tax.singular}
                      onChange={e => {
                        const updated = [...taxonomies];
                        updated[idx].singular = e.target.value;
                        onUpdateTaxonomies(updated);
                      }}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-800/80 border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 mb-1 block">Plural</label>
                    <input
                      type="text"
                      value={tax.plural}
                      onChange={e => {
                        const updated = [...taxonomies];
                        updated[idx].plural = e.target.value;
                        onUpdateTaxonomies(updated);
                      }}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-800/80 border border-white/10 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs">
                  <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tax.hierarchical}
                      onChange={e => {
                        const updated = [...taxonomies];
                        updated[idx].hierarchical = e.target.checked;
                        onUpdateTaxonomies(updated);
                      }}
                      className="rounded accent-violet-500"
                    />
                    Hierarchical (Categories with parent/child)
                  </label>
                  <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tax.showInRest}
                      onChange={e => {
                        const updated = [...taxonomies];
                        updated[idx].showInRest = e.target.checked;
                        onUpdateTaxonomies(updated);
                      }}
                      className="rounded accent-violet-500"
                    />
                    Show in REST API
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Custom Fields (ACF Pro Alternative & Page Builder Integrations) */}
      {activeTab === 'fields' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Custom Field Groups (ACF Pro Alternative)</h3>
              <p className="text-xs text-slate-400">Native integration with Bricks, Breakdance, Oxygen, Elementor, WPML, and TranslatePress</p>
            </div>
            <button
              onClick={handleAddFieldGroup}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shadow-md transition-all"
            >
              <Plus className="w-4 h-4" /> Add Field Group
            </button>
          </div>

          <div className="space-y-6">
            {fieldGroups.map((fg, gIdx) => (
              <div
                key={fg.id}
                className="p-6 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300">
                      <Box className="w-5 h-5" />
                    </div>
                    <div>
                      <input
                        type="text"
                        value={fg.title}
                        onChange={e => {
                          const updated = [...fieldGroups];
                          updated[gIdx].title = e.target.value;
                          onUpdateFieldGroups(updated);
                        }}
                        className="text-base font-bold text-white bg-transparent border-b border-white/20 focus:border-violet-500 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleAddFieldToGroup(fg.id)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-500/40 text-emerald-200 text-xs font-semibold transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Field
                    </button>
                    <button
                      onClick={() => onUpdateFieldGroups(fieldGroups.filter(g => g.id !== fg.id))}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-300 hover:text-white bg-rose-500/15 hover:bg-rose-600 border border-rose-500/30 transition-all cursor-pointer"
                      title="Delete this field group"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Group</span>
                    </button>
                  </div>
                </div>

                {/* Page Builder & Multilingual Integrations */}
                <div className="p-3.5 rounded-xl bg-slate-800/40 border border-white/5">
                  <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-2">
                    Page Builder & Multilingual Integrations
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
                    {(
                      [
                        { key: 'bricks', label: 'Bricks Builder' },
                        { key: 'breakdance', label: 'Breakdance' },
                        { key: 'oxygen', label: 'Oxygen Builder' },
                        { key: 'elementor', label: 'Elementor' },
                        { key: 'wpml', label: 'WPML' },
                        { key: 'translatePress', label: 'TranslatePress' },
                      ] as const
                    ).map(builder => {
                      const isEnabled = fg.integrations[builder.key];
                      return (
                        <button
                          key={builder.key}
                          type="button"
                          onClick={() => {
                            const updated = [...fieldGroups];
                            updated[gIdx].integrations[builder.key] = !isEnabled;
                            onUpdateFieldGroups(updated);
                          }}
                          className={`p-2 rounded-lg border text-center transition-all flex items-center justify-center gap-1.5 ${
                            isEnabled
                              ? 'bg-violet-600/30 border-violet-500 text-white font-semibold'
                              : 'bg-slate-900/40 border-white/5 text-slate-400'
                          }`}
                        >
                          <CheckCircle2 className={`w-3.5 h-3.5 ${isEnabled ? 'text-violet-400' : 'text-slate-600'}`} />
                          {builder.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Options Page Locations */}
                {optionsPages.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-slate-800/40 border border-white/5">
                    <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-2">
                      Display on Global Options Pages
                    </span>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {optionsPages.map(opt => {
                        const attached = (fg.locationOptionsPages || []).includes(opt.slug);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              const updated = [...fieldGroups];
                              const current = updated[gIdx].locationOptionsPages || [];
                              updated[gIdx].locationOptionsPages = attached
                                ? current.filter(s => s !== opt.slug)
                                : [...current, opt.slug];
                              onUpdateFieldGroups(updated);
                            }}
                            className={`p-2 rounded-lg border text-center transition-all flex items-center justify-center gap-1.5 ${
                              attached
                                ? 'bg-emerald-600/30 border-emerald-500 text-white font-semibold'
                                : 'bg-slate-900/40 border-white/5 text-slate-400'
                            }`}
                          >
                            <CheckCircle2 className={`w-3.5 h-3.5 ${attached ? 'text-emerald-400' : 'text-slate-600'}`} />
                            {opt.pageTitle}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Fields list */}
                <div className="space-y-2">
                  {fg.fields.map((f, fIdx) => (
                    <div
                      key={f.id}
                      className="p-3 rounded-xl bg-slate-800/60 border border-white/5 flex flex-col md:flex-row items-center gap-3"
                    >
                      <span className="text-xs font-mono text-slate-400 w-6">#{fIdx + 1}</span>
                      <input
                        type="text"
                        value={f.label}
                        onChange={e => {
                          const updated = [...fieldGroups];
                          updated[gIdx].fields[fIdx].label = e.target.value;
                          onUpdateFieldGroups(updated);
                        }}
                        placeholder="Field Label"
                        className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-white/10 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={f.name}
                        onChange={e => {
                          const updated = [...fieldGroups];
                          updated[gIdx].fields[fIdx].name = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
                          onUpdateFieldGroups(updated);
                        }}
                        placeholder="meta_key_name"
                        className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-white/10 text-xs text-white font-mono"
                      />
                      <select
                        value={f.type}
                        onChange={e => {
                          const updated = [...fieldGroups];
                          updated[gIdx].fields[fIdx].type = e.target.value as any;
                          onUpdateFieldGroups(updated);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-900/80 border border-white/10 text-xs text-slate-200 cursor-pointer"
                      >
                        <option value="text">Text</option>
                        <option value="textarea">Textarea</option>
                        <option value="wysiwyg">WYSIWYG Editor</option>
                        <option value="number">Number</option>
                        <option value="color">Color Picker</option>
                        <option value="image">Image / Media</option>
                        <option value="date">Date</option>
                        <option value="toggle">Toggle / True-False</option>
                        <option value="repeater">Repeater</option>
                      </select>
                      <label className="flex items-center gap-1.5 text-xs text-slate-300 shrink-0 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={f.required}
                          onChange={e => {
                            const updated = [...fieldGroups];
                            updated[gIdx].fields[fIdx].required = e.target.checked;
                            onUpdateFieldGroups(updated);
                          }}
                          className="rounded accent-violet-500"
                        />
                        Required
                      </label>
                      <label className="flex items-center gap-1.5 text-xs text-slate-300 shrink-0 cursor-pointer" title="Allow [mwp_option] to print this value on the front end">
                        <input
                          type="checkbox"
                          checked={!!f.public}
                          onChange={e => {
                            const updated = [...fieldGroups];
                            updated[gIdx].fields[fIdx].public = e.target.checked;
                            onUpdateFieldGroups(updated);
                          }}
                          className="rounded accent-violet-500"
                        />
                        Public
                      </label>
                      <button
                        onClick={() => handleRemoveFieldFromGroup(fg.id, f.id)}
                        className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-rose-300 hover:text-white bg-rose-500/15 hover:bg-rose-600 border border-rose-500/30 rounded-lg transition-colors shrink-0 cursor-pointer"
                        title="Delete field"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Options Pages */}
      {activeTab === 'options' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Global Options Pages</h3>
              <p className="text-xs text-slate-400">Register global administrative option screens (e.g. Header, Footer, Brand Settings)</p>
            </div>
            <button
              onClick={handleAddOptionsPage}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shadow-md transition-all"
            >
              <Plus className="w-4 h-4" /> Add Options Page
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {optionsPages.map((opt, idx) => (
              <div
                key={opt.id}
                className="p-5 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl space-y-4"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center font-mono font-bold text-xs">
                      #{idx + 1}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{opt.pageTitle}</h4>
                      <span className="text-[11px] font-mono text-slate-400">menu: {opt.menuTitle}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveOptionsPage(opt.id)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-300 hover:text-white bg-rose-500/15 hover:bg-rose-600 border border-rose-500/30 transition-all cursor-pointer"
                    title="Delete this options page"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 mb-1 block">Menu Title</label>
                    <input
                      type="text"
                      value={opt.menuTitle}
                      onChange={e => {
                        const updated = [...optionsPages];
                        updated[idx].menuTitle = e.target.value;
                        onUpdateOptionsPages(updated);
                      }}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-800/80 border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 mb-1 block">Page Title</label>
                    <input
                      type="text"
                      value={opt.pageTitle}
                      onChange={e => {
                        const updated = [...optionsPages];
                        updated[idx].pageTitle = e.target.value;
                        onUpdateOptionsPages(updated);
                      }}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-800/80 border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 mb-1 block">Menu Slug</label>
                    <input
                      type="text"
                      value={opt.slug}
                      onChange={e => {
                        const updated = [...optionsPages];
                        updated[idx].slug = e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '');
                        onUpdateOptionsPages(updated);
                      }}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-800/80 border border-white/10 text-xs font-mono text-white"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {fieldGroups.filter(fg => (fg.locationOptionsPages || []).includes(opt.slug)).length === 0 && (
                    <span className="text-[11px] text-amber-300/80">
                      No fields attached yet — open a field group in the Field Groups tab and tick this page under "Display on Global Options Pages".
                    </span>
                  )}
                  {fieldGroups
                    .filter(fg => (fg.locationOptionsPages || []).includes(opt.slug))
                    .map(fg => (
                      <span
                        key={fg.id}
                        className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-[10px] font-semibold"
                      >
                        {fg.title} · {fg.fields.length} fields
                      </span>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
