import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getUserById, updateUser } from '@/lib/db/users'
import { completeAuthUserOnboarding } from '@/lib/supabase/auth-db'

// GET /api/user - Get current user
export async function GET() {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const user = await getUserById(session.user.id)
    
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }
    
    return NextResponse.json({ user })
  } catch (error) {
    console.error('Error fetching user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PATCH /api/user - Update current user
export async function PATCH(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    
    // Don't allow updating certain fields
    delete body.id
    delete body.email
    delete body.created_at
    
    // Map camelCase from client to snake_case for DB
    const updates: Record<string, unknown> = {}

    // Basic fields
    if (body.name !== undefined) updates.name = body.name
    if (body.age !== undefined) updates.age = body.age
    if (body.bio !== undefined) updates.bio = body.bio
    if (body.phone !== undefined) updates.phone = body.phone
    if (body.occupation !== undefined) updates.occupation = body.occupation
    if (body.photos !== undefined) updates.photos = body.photos

    // User type
    if (body.userType !== undefined) {
      updates.user_type = body.userType === 'landlord' ? 'landlord' : 'tenant'
    }

    // Student-specific fields
    if (body.schoolId !== undefined) updates.school_id = body.schoolId
    if (body.studentType !== undefined) updates.student_type = body.studentType
    if (body.graduationYear !== undefined) updates.graduation_year = body.graduationYear
    if (body.fundingSources !== undefined) updates.funding_sources = body.fundingSources
    if (body.academicTermStart !== undefined) updates.academic_term_start = body.academicTermStart
    if (body.academicTermEnd !== undefined) updates.academic_term_end = body.academicTermEnd
    if (body.leaseDurationMonths !== undefined) updates.lease_duration_months = body.leaseDurationMonths
    if (body.eduEmail !== undefined) updates.edu_email = body.eduEmail
    if (body.budgetMin !== undefined) updates.budget_min = body.budgetMin
    if (body.budgetMax !== undefined) updates.budget_max = body.budgetMax
    if (body.locationRadius !== undefined) updates.location_radius = body.locationRadius
    if (body.preferredNeighborhoods !== undefined) updates.preferred_neighborhoods = body.preferredNeighborhoods

    // Landlord-specific fields
    if (body.propertyAddress !== undefined) updates.property_address = body.propertyAddress
    if (body.targetSchoolIds !== undefined) updates.target_school_ids = body.targetSchoolIds
    if (body.preferredStudentTypes !== undefined) updates.preferred_student_types = body.preferredStudentTypes
    if (body.verificationRequirements !== undefined) updates.verification_requirements = body.verificationRequirements
    if (body.landlordPriorities !== undefined) updates.landlord_priorities = body.landlordPriorities
    if (body.landlordDealbreakers !== undefined) updates.landlord_dealbreakers = body.landlordDealbreakers
    if (body.minLeaseMonths !== undefined) updates.min_lease_months = body.minLeaseMonths
    if (body.maxLeaseMonths !== undefined) updates.max_lease_months = body.maxLeaseMonths
    
    const user = await updateUser(session.user.id, updates)
    
    if (!user) {
      return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
    }
    
    return NextResponse.json({ user })
  } catch (error) {
    console.error('Error updating user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/user - Complete onboarding with optional profile data
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    let profileData: Record<string, unknown> = {}
    try {
      const body = await request.json()
      
      // Map camelCase from client to snake_case for DB
      if (body.age !== undefined) profileData.age = body.age
      if (body.bio !== undefined) profileData.bio = body.bio
      if (body.occupation !== undefined) profileData.occupation = body.occupation
      if (body.phone !== undefined) profileData.phone = body.phone
      if (body.userType !== undefined) {
        profileData.user_type = body.userType === 'landlord' ? 'landlord' : 'tenant'
      }

      // Student-specific fields
      if (body.schoolId !== undefined) profileData.school_id = body.schoolId
      if (body.studentType !== undefined) profileData.student_type = body.studentType
      if (body.graduationYear !== undefined) profileData.graduation_year = body.graduationYear
      if (body.fundingSources !== undefined) profileData.funding_sources = body.fundingSources
      if (body.academicTermStart !== undefined) profileData.academic_term_start = body.academicTermStart
      if (body.academicTermEnd !== undefined) profileData.academic_term_end = body.academicTermEnd
      if (body.leaseDurationMonths !== undefined) profileData.lease_duration_months = body.leaseDurationMonths
      if (body.eduEmail !== undefined) profileData.edu_email = body.eduEmail
      if (body.budgetMin !== undefined) profileData.budget_min = body.budgetMin
      if (body.budgetMax !== undefined) profileData.budget_max = body.budgetMax
      if (body.locationRadius !== undefined) profileData.location_radius = body.locationRadius
      if (body.preferredNeighborhoods !== undefined) profileData.preferred_neighborhoods = body.preferredNeighborhoods

      // Landlord-specific fields
      if (body.propertyAddress !== undefined) profileData.property_address = body.propertyAddress
      if (body.targetSchoolIds !== undefined) profileData.target_school_ids = body.targetSchoolIds
      if (body.preferredStudentTypes !== undefined) profileData.preferred_student_types = body.preferredStudentTypes
      if (body.verificationRequirements !== undefined) profileData.verification_requirements = body.verificationRequirements
      if (body.landlordPriorities !== undefined) profileData.landlord_priorities = body.landlordPriorities
      if (body.landlordDealbreakers !== undefined) profileData.landlord_dealbreakers = body.landlordDealbreakers
      if (body.minLeaseMonths !== undefined) profileData.min_lease_months = body.minLeaseMonths
      if (body.maxLeaseMonths !== undefined) profileData.max_lease_months = body.maxLeaseMonths
    } catch {
      // No body or invalid JSON - that's okay, just complete onboarding
    }
    
    // Update user profile if data provided
    if (Object.keys(profileData).length > 0) {
      const updateResult = await updateUser(session.user.id, profileData)
      if (!updateResult) {
        console.error('updateUser failed for user', session.user.id, '– profile data may not have been saved')
      }
    }
    
    // Use the auth-db function that tries both ID and email
    const success = await completeAuthUserOnboarding(
      session.user.id,
      session.user.email || undefined
    )
    
    if (!success) {
      return NextResponse.json({ error: 'Failed to complete onboarding' }, { status: 500 })
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error completing onboarding:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
