# Makes one page per person in _data/people.csv, at /people/<slug>/.
#
# The slug is generated from the Instructor name; there is no slug column.
# Known risks of that choice (keep these in mind when editing the sheet):
#
#   1. RENAMES CHANGE URLS. Editing someone's name in the sheet (typo fix,
#      middle initial, name change) changes their page URL. The old URL
#      starts returning 404 and Google has to re-index the new one. The build
#      cannot detect this, because it only sees the current sheet.
#
#   2. SAME NAME = SAME URL. Rows whose names produce the same slug are merged
#      into one page (courses combined) and the build prints a warning. That is
#      right for one person with several course rows, wrong for two different
#      people who share a name.
#
#   3. RUBY AND JS MUST AGREE. CommunityMap.slugify below must stay identical
#      to slugify() in js/utils.js, or the map's "View profile" links and
#      ?p= lookups will point to pages that don't exist.
#
# Warnings go to the build log, and show as annotations on the GitHub Actions run.
module CommunityMap
  def self.slugify(name)
    name.to_s
        .unicode_normalize(:nfkd)
        .gsub(/[̀-ͯ]/, "")   # drop accents: José -> Jose
        .downcase
        .gsub(/[^a-z0-9]+/, "-")
        .gsub(/\A-+|-+\z/, "")
  end

  class PeoplePages < Jekyll::Generator
    safe true

    def generate(site)
      rows = site.data["people"] || []
      groups = {}

      rows.each do |row|
        # Same rule the map uses (app.csv include_col): only rows marked "Y"
        next unless row["Instructor Assigned"].to_s.strip == "Y"

        name = row["Instructor"].to_s.strip
        slug = CommunityMap.slugify(name)
        if slug.empty?
          warn_build("No page for \"#{name}\": the name has no letters or digits to build a URL from.")
          next
        end
        (groups[slug] ||= []) << row
      end

      groups.each do |slug, group|
        if group.length > 1
          names = group.map { |r| r["Instructor"].to_s.strip }.uniq
          warn_build("#{group.length} rows share /people/#{slug}/ (#{names.join(' / ')}). " \
                     "Merged into one page. If these are different people, they need distinct names in the sheet.")
        end

        row     = group.first
        courses = group.map { |r| r["Course Title"].to_s.strip }.reject(&:empty?).uniq

        page = Jekyll::PageWithoutAFile.new(site, site.source, File.join("people", slug), "index.html")
        page.data["layout"]      = "person"
        page.data["title"]       = row["Instructor"].to_s.strip
        page.data["description"] = [
          row["Instructor"].to_s.strip, row["Department"].to_s.strip, courses.join(", ")
        ].reject(&:empty?).join(" · ") + " — Colorado State University"
        page.data["slug"]    = slug
        page.data["person"]  = row
        page.data["courses"] = courses
        site.pages << page
      end

      Jekyll.logger.info "People pages:", "#{groups.size} generated"
    end

    private

    def warn_build(msg)
      Jekyll.logger.warn "People pages:", msg
      puts "::warning title=People pages::#{msg}" if ENV["GITHUB_ACTIONS"]
    end
  end
end
