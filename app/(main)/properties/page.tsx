'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useAppStore } from '../../store';
import Header from '../../components/Header';
import EmptyState from '../../components/EmptyState';
import { Building2, Plus, MapPin, Bed, Bath, DollarSign, Trash2, GraduationCap } from 'lucide-react';
import type { House } from '../../types';

export default function PropertiesPage() {
  const router = useRouter();
  const { currentUser } = useAppStore();
  const [properties, setProperties] = useState<House[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadProperties() {
      setIsLoading(true);
      try {
        const res = await fetch('/api/houses?mine=true');
        const data = await res.json();
        if (data.houses) {
          setProperties(data.houses.map((h: Record<string, unknown>) => ({
            id: h.id,
            photos: h.photos || [],
            formattedAddress: h.formatted_address,
            city: h.city,
            state: h.state,
            zipCode: h.zip_code,
            propertyType: h.property_type,
            bedrooms: h.bedrooms,
            bathrooms: h.bathrooms,
            rent: h.rent,
            availableDate: h.available_date,
            listerId: h.lister_id,
            createdAt: h.created_at,
            schoolId: h.school_id,
            distanceToCampus: h.distance_to_campus,
            availableTerm: h.available_term,
            availableYear: h.available_year,
            features: {
              petFriendly: h.pet_friendly,
              parking: h.parking,
              laundry: h.laundry,
              furnished: h.furnished,
            },
          })));
        }
      } catch (err) {
        console.error('Failed to load properties:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadProperties();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await fetch(`/api/houses/${id}`, { method: 'DELETE' });
      setProperties(prev => prev.filter(p => p.id !== id));
    } catch (err) {
      console.error('Failed to delete property:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <motion.div className="w-10 h-10 border-2 border-purple-400/30 border-t-purple-400 rounded-full"
            animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-100" style={{ fontFamily: 'var(--font-bricolage)' }}>
              My Properties
            </h1>
            <p className="text-sm text-slate-400">{properties.length} listing{properties.length !== 1 ? 's' : ''}</p>
          </div>
          <button onClick={() => router.push('/contracts/create')}
            className="btn btn-primary flex items-center gap-2 text-sm">
            <Plus size={16} /> Add Property
          </button>
        </div>

        {properties.length === 0 ? (
          <EmptyState
            icon={<Building2 size={40} />}
            title="No properties listed"
            description="Add your first rental property to start receiving student interest."
            action={{ label: 'Add Property', onClick: () => router.push('/contracts/create') }}
          />
        ) : (
          <div className="space-y-3">
            {properties.map(property => (
              <motion.div key={property.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card p-4">
                <div className="flex gap-3">
                  {property.photos.length > 0 ? (
                    <img src={property.photos[0]} alt="" className="w-20 h-20 rounded-xl object-cover shrink-0" />
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-dark-700 flex items-center justify-center shrink-0">
                      <Building2 size={24} className="text-slate-600" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-100 text-sm truncate">{property.formattedAddress}</h3>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                      <span className="flex items-center gap-1"><Bed size={12} /> {property.bedrooms} bd</span>
                      <span className="flex items-center gap-1"><Bath size={12} /> {property.bathrooms} ba</span>
                      <span className="flex items-center gap-1 text-emerald-400"><DollarSign size={12} /> {property.rent?.toLocaleString()}/mo</span>
                    </div>
                    {property.distanceToCampus != null && (
                      <p className="text-xs text-purple-400 mt-1 flex items-center gap-1">
                        <GraduationCap size={12} /> {property.distanceToCampus.toFixed(1)} mi from campus
                      </p>
                    )}
                  </div>
                  <button onClick={() => handleDelete(property.id)}
                    className="w-8 h-8 rounded-lg bg-dark-700 flex items-center justify-center hover:bg-red-600/20 transition-all shrink-0">
                    <Trash2 size={14} className="text-slate-500" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
