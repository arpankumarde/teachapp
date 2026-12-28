// The catalogue as SQL. Every rule here mirrors a Testkart endpoint, so change both sides together:
// teachers/profile, {tests,courses,live-tests,shop,bundles}/details and reviews/list. Answers have
// the endpoints' own shape, cut down to the fields a store shows. The columns the teachapp role may
// read, and the two teachapp_* views, come from deploy/store-catalog.sql.

import type { Kind } from "./product"

type Row = Record<string, unknown>
export type Query = (
  text: string,
  params: unknown[]
) => Promise<{ rows: Row[] }>

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v))
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : (v ?? null))

// A discount counts only when it sits strictly between zero and the list price.
function discountOf(price: unknown, discount: unknown) {
  const list = num(price) ?? 0
  const value = num(discount)
  return value === null || value <= 0 || value >= list ? null : value
}

// Lists are saved as JSON, or as JSON inside a string on older rows.
function jsonList(v: unknown) {
  if (typeof v !== "string") return v
  try {
    return JSON.parse(v) as unknown
  } catch {
    return null
  }
}

export async function loadProfile(query: Query, slug: string) {
  const { rows: teachers } = await query(
    `select t.id, t.slug, t.display_name, t.avatar_url, t.bio, t.tagline, t.academy_name,
       t.languages, t.location, t.expertise_areas, t.years_of_experience, t.website_url,
       t.social_links, t.created_at,
       coalesce(t.followers_count_override::bigint,
         (select count(*) from teacher_follows f where f.teacher_id = t.id)) as followers
     from teachers t
     where t.slug = $1 and t.is_active`,
    [slug]
  )
  const teacher = teachers[0]
  if (!teacher) return null
  const id = [teacher.id]

  const { rows: courses } = await query(
    `select c.id, c.slug, c.title, c.description, c.thumbnail_url, c.thumbnail_image_url,
       c.price, c.discount_price, c.language, c.exam_name,
       (select avg(r.rating) from reviews r where r.course_id = c.id) as rating,
       (select count(*) from reviews r where r.course_id = c.id) as ratings
     from courses c
     where c.teacher_id = $1 and c.status = 'published' and c.visibility = 'public'
     order by c.created_at desc`,
    id
  )
  const { rows: notes } = await query(
    `select p.id, p.slug, p.title, p.thumbnail_url, p.category, p.exam_name, p.page_count,
       p.language, p.price, p.discount_price, p.rating, p.total_purchases,
       (select count(*) from reviews r where r.digital_product_id = p.id) as ratings,
       (select count(*) from teachapp_note_files f where f.product_id = p.id and f.id > 0) as files
     from digital_products p
     where p.teacher_id = $1 and p.status = 'published' and p.visibility = 'public'
     order by p.created_at desc`,
    id
  )
  // A live test is sold through its own row, on top of the test series that holds its paper.
  const { rows: tests } = await query(
    `select m.id, m.slug, m.title, m.description, m.subject, m.price, m.discount_price,
       m.total_questions, m.thumbnail_url, m.total_tests, m.free_tests_count,
       m.students_enrolled, m.rating, m.reviews_count, m.exam_name, m.language,
       (select coalesce(sum(i.duration_minutes), 0) from mock_test_items i
         where i.package_id = m.id) as minutes,
       l.id as live_id, l.price as live_price, l.discount_price as live_discount_price,
       l.start_time
     from mock_tests m
     left join live_tests l on l.mock_test_id = m.id and l.is_active
     where m.teacher_id = $1 and m.is_published and m.deleted_at is null
       and m.visibility = 'public' and (l.id is null or l.visibility = 'public')
     order by m.created_at desc`,
    id
  )
  const { rows: bundles } = await query(
    `select b.id, b.slug, b.title, b.thumbnail_url, b.price, b.original_price,
       (select count(*) from course_bundle_items i where i.bundle_id = b.id) as items
     from course_bundles b
     where b.teacher_id = $1 and b.is_published and b.visibility = 'public'
     order by b.created_at desc`,
    id
  )

  return {
    teacher: {
      id: teacher.id,
      slug: teacher.slug,
      displayName: teacher.display_name,
      avatarUrl: teacher.avatar_url,
      bio: teacher.bio,
      tagline: teacher.tagline,
      academyName: teacher.academy_name,
      languages: teacher.languages,
      location: teacher.location,
      expertiseAreas: teacher.expertise_areas,
      yearsOfExperience: teacher.years_of_experience,
      websiteUrl: teacher.website_url,
      socialLinks: teacher.social_links,
      joinedAt: iso(teacher.created_at),
    },
    followerCount: Number(teacher.followers),
    courses: courses.map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      description: c.description,
      thumbnailUrl: c.thumbnail_url,
      thumbnailImageUrl: c.thumbnail_image_url,
      price: Number(c.price),
      discountPrice: discountOf(c.price, c.discount_price),
      language: c.language,
      examName: c.exam_name,
      avgRating: num(c.rating),
      ratingsCount: Number(c.ratings),
    })),
    products: notes.map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      thumbnailUrl: p.thumbnail_url,
      category: p.category,
      examName: p.exam_name,
      pageCount: p.page_count,
      language: p.language,
      price: Number(p.price),
      discountPrice: discountOf(p.price, p.discount_price),
      rating: Number(p.rating) || null,
      totalPurchases: p.total_purchases ?? 0,
      ratingsCount: Number(p.ratings),
      fileCount: Number(p.files),
    })),
    tests: tests
      .filter((t) => t.live_id === null)
      .map((t) => ({
        id: t.id,
        slug: t.slug,
        title: t.title,
        description: t.description,
        subject: t.subject,
        price: Number(t.price),
        discountPrice: num(t.discount_price),
        rating: num(t.rating),
        durationMinutes: Number(t.minutes),
        totalQuestions: t.total_questions,
        thumbnailUrl: t.thumbnail_url,
        totalTests: t.total_tests,
        freeTestsCount: t.free_tests_count,
        studentsEnrolled: t.students_enrolled,
        reviewsCount: t.reviews_count,
        examName: t.exam_name,
        language: t.language,
      })),
    liveTests: tests
      .filter((t) => t.live_id !== null)
      .map((t) => ({
        id: t.live_id,
        slug: t.slug,
        title: t.title,
        description: t.description,
        examName: t.exam_name,
        price: Number(t.live_price),
        discountPrice: discountOf(t.live_price, t.live_discount_price),
        startTime: iso(t.start_time),
        thumbnailUrl: t.thumbnail_url,
        durationMinutes: Number(t.minutes),
        language: t.language,
      })),
    bundles: bundles.map((b) => ({
      id: b.id,
      slug: b.slug,
      title: b.title,
      thumbnailUrl: b.thumbnail_url,
      price: Number(b.price),
      originalPrice: Number(b.original_price),
      itemCount: Number(b.items),
    })),
  }
}

async function loadReviews(
  query: Query,
  column: "mock_test_id" | "course_id" | "digital_product_id",
  id: unknown
) {
  const { rows } = await query(
    `select id, rating, review_text, teacher_reply, created_at, reviewer_name, test_item_title
     from teachapp_reviews where ${column} = $1 order by created_at desc`,
    [id]
  )
  return rows.map((r) => ({
    id: r.id,
    rating: Number(r.rating),
    reviewText: r.review_text,
    teacherReply: r.teacher_reply,
    createdAt: iso(r.created_at),
    reviewerName: r.reviewer_name,
    testItemTitle: r.test_item_title,
  }))
}

export function loadTestReviews(query: Query, id: number) {
  return loadReviews(query, "mock_test_id", id)
}

async function loadTest(query: Query, slug: string) {
  const { rows } = await query(
    `select m.id, m.description, m.long_description, m.what_you_learn, m.requirements, m.languages
     from mock_tests m
     where m.slug = $1 and m.is_published and m.deleted_at is null
       and not exists (select 1 from live_tests l where l.mock_test_id = m.id)`,
    [slug]
  )
  const test = rows[0]
  if (!test) return null
  const { rows: items } = await query(
    `select i.id, i.title, i.is_free, i.scheduled_date, i.folder_id,
       (select count(*) from test_questions q join test_item_subjects s on s.id = q.subject_id
         where s.test_item_id = i.id) as questions,
       case
         when i.subject_wise_timing then
           (select coalesce(sum(s.duration_minutes), 0) from test_item_subjects s
             where s.test_item_id = i.id)
         when i.question_wise_timing then
           (select ceil(coalesce(sum(q.duration_seconds), 0) / 60.0) from test_questions q
             where q.test_id = i.id)
         else i.duration_minutes
       end as minutes
     from mock_test_items i
     where i.package_id = $1 and i.deleted_at is null
     order by i.order_index`,
    [test.id]
  )
  const { rows: folders } = await query(
    `select id, parent_id, title from series_folders
     where package_id = $1 order by position, id`,
    [test.id]
  )
  return {
    id: test.id,
    folders: folders.map((f) => ({
      id: f.id,
      parentId: f.parent_id,
      title: f.title,
    })),
    package: {
      description: test.description,
      longDescription: test.long_description,
      whatYouLearn: jsonList(test.what_you_learn),
      requirements: jsonList(test.requirements),
      languages: test.languages,
    },
    // A test with no questions is listed only while it is still to open.
    items: items
      .map((i) => ({
        id: i.id,
        title: i.title,
        isFree: i.is_free,
        folderId: i.folder_id,
        scheduledDate: iso(i.scheduled_date),
        totalQuestions: Number(i.questions),
        durationMinutes: Number(i.minutes),
      }))
      .filter(
        (i) =>
          i.totalQuestions > 0 ||
          (!!i.scheduledDate &&
            new Date(String(i.scheduledDate)).getTime() > Date.now())
      ),
  }
}

async function loadCourse(query: Query, slug: string) {
  const { rows } = await query(
    `select id, description, languages, access_months
     from courses where slug = $1 and status = 'published'`,
    [slug]
  )
  const course = rows[0]
  if (!course) return null
  const { rows: sections } = await query(
    `select s.title, (select count(*) from course_lessons l where l.section_id = s.id) as lessons
     from course_sections s where s.course_id = $1 order by s.order_index`,
    [course.id]
  )
  return {
    id: course.id,
    description: course.description,
    languages: course.languages,
    accessMonths: course.access_months,
    // Only how many lessons a chapter has is shown before buying.
    sections: sections.map((s) => ({
      title: s.title,
      lessons: Array.from({ length: Number(s.lessons) }, () => ({})),
    })),
    reviews: await loadReviews(query, "course_id", course.id),
  }
}

async function loadLive(query: Query, slug: string) {
  const { rows } = await query(
    `select l.id, l.description, l.start_time, l.end_time, l.max_seats, l.has_prizes,
       l.total_prize_pool, m.description as paper_description,
       case when l.registration_deadline < l.start_time then null
         else l.registration_deadline end as registration_deadline,
       (select count(*) from test_questions q join mock_test_items i on i.id = q.test_id
         where i.package_id = m.id) as questions,
       (select sum(case
           when d.duration_minutes > 0 then d.duration_minutes * 60
           when not coalesce(d.subject_wise_timing, false)
             and not coalesce(d.question_wise_timing, false) then 0
           when d.question_wise_timing and d.by_question > 0 then d.by_question
           when d.subject_wise_timing and d.by_subject > 0 then d.by_subject
           else greatest(d.by_question, d.by_subject)
         end)
         from (select i.duration_minutes, i.subject_wise_timing, i.question_wise_timing,
             (select coalesce(sum(q.duration_seconds), 0) from test_questions q
               where q.test_id = i.id) as by_question,
             (select coalesce(sum(s.duration_minutes), 0) * 60 from test_item_subjects s
               where s.test_item_id = i.id) as by_subject
           from mock_test_items i where i.package_id = m.id) d) as seconds
     from live_tests l
     join mock_tests m on m.id = l.mock_test_id
     where m.slug = $1 and l.is_active`,
    [slug]
  )
  const live = rows[0]
  // No tests in the paper: Testkart answers "not found" too.
  if (!live || live.seconds === null) return null
  return {
    id: live.id,
    description: live.description,
    startTime: iso(live.start_time),
    endTime: iso(live.end_time),
    registrationDeadline: iso(live.registration_deadline),
    maxSeats: live.max_seats,
    hasPrizes: live.has_prizes,
    totalPrizePool: Number(live.total_prize_pool),
    mockTestDetails: {
      description: live.paper_description,
      totalQuestions: Number(live.questions),
      durationMinutes: Math.ceil(Number(live.seconds) / 60),
    },
  }
}

async function loadNotes(query: Query, slug: string) {
  const { rows } = await query(
    `select id, description, short_description, languages
     from digital_products where slug = $1 and status = 'published'`,
    [slug]
  )
  const product = rows[0]
  if (!product) return null
  const { rows: files } = await query(
    `select id, title, page_count, file_size_bytes, preview_pages, section_id
     from teachapp_note_files where product_id = $1 order by order_index, id`,
    [product.id]
  )
  const { rows: sections } = await query(
    `select id, title from digital_product_sections
     where product_id = $1 order by order_index, id`,
    [product.id]
  )
  // Notes still show without their texts where store-catalog.sql has not been run again.
  const { rows: texts } = await query(
    `select id, title, section_id, is_preview from digital_product_texts
     where product_id = $1 order by order_index, id`,
    [product.id]
  ).catch((e: unknown) => {
    console.error("[note texts]", e instanceof Error ? e.message : e)
    return { rows: [] as Row[] }
  })
  return {
    id: product.id,
    product: {
      description: product.description,
      shortDescription: product.short_description,
      languages: product.languages,
      files: files.map((f) => ({
        id: f.id,
        title: f.title,
        pageCount: f.page_count,
        fileSizeBytes: Number(f.file_size_bytes) || null,
        previewPages: f.preview_pages,
        sectionId: f.section_id,
      })),
      sections,
      texts: texts.map((t) => ({
        id: t.id,
        title: t.title,
        sectionId: t.section_id,
        isPreview: t.is_preview,
      })),
    },
    reviews: await loadReviews(query, "digital_product_id", product.id),
  }
}

async function loadBundle(query: Query, slug: string) {
  const { rows } = await query(
    `select id, description, access_months
     from course_bundles where slug = $1 and is_published`,
    [slug]
  )
  const bundle = rows[0]
  if (!bundle) return null
  const { rows: items } = await query(
    `select 'course' as type, c.id, c.slug, c.title, c.price, null::int as questions,
       null::int as minutes, i.order_index, 1 as place
     from course_bundle_items i join courses c on c.id = i.course_id
     where i.bundle_id = $1 and i.item_type = 'course' and c.status = 'published'
     union all
     select 'test', m.id, m.slug, m.title, m.price, m.total_questions, m.duration_minutes,
       i.order_index, 2
     from course_bundle_items i join mock_tests m on m.id = i.mock_test_id
     where i.bundle_id = $1 and i.item_type = 'test' and m.is_published and m.deleted_at is null
     union all
     select 'digital_product', p.id, p.slug, p.title, p.price, null, null, i.order_index, 3
     from course_bundle_items i join digital_products p on p.id = i.digital_product_id
     where i.bundle_id = $1 and i.item_type = 'digital_product' and p.status = 'published'
       and p.is_published
     order by order_index, place`,
    [bundle.id]
  )
  return {
    id: bundle.id,
    description: bundle.description,
    accessMonths: bundle.access_months,
    items: items.map((i) => ({
      type: i.type,
      id: i.id,
      slug: i.slug,
      title: i.title,
      price: Number(i.price),
      totalQuestions: i.questions,
      durationMinutes: i.minutes,
    })),
  }
}

const LOAD: Record<
  Kind,
  (query: Query, slug: string) => Promise<({ id: unknown } & Row) | null>
> = {
  test: loadTest,
  course: loadCourse,
  live: loadLive,
  notes: loadNotes,
  bundle: loadBundle,
}

export function loadDetails(query: Query, kind: Kind, slug: string) {
  return LOAD[kind](query, slug)
}

const COUNT_VIEW: Partial<Record<Kind, string>> = {
  test: "update mock_tests set views = views + 1 where id = $1",
  course: "update courses set views = views + 1 where id = $1",
  notes: "update digital_products set views = views + 1 where id = $1",
  live: "update live_tests set view_count = view_count + 1 where id = $1",
}

// Testkart's details endpoints count a view each time they are asked, so a store does too.
export async function countView(query: Query, kind: Kind, id: unknown) {
  const text = COUNT_VIEW[kind]
  if (text) await query(text, [id])
}
