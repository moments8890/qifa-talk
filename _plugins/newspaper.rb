require 'date'

module QifaTalk
  # Build the public edition from the same event pages used by Notion sync and translations.
  class Newspaper < Jekyll::Generator
    priority :lowest

    SECTIONS = { '/' => 'top', '/past/' => 'past', '/upcoming/' => 'upcoming', '/about/' => 'about' }.freeze
    FILMS = { 'F001' => 'All Quiet on the Western Front', 'F002' => 'Revolutionary Road' }.freeze

    def generate(site)
      @translator = Translator.new(site)
      @site = site
      @routes = SECTIONS.dup
      records = site.pages.filter_map do |page|
        next unless page.data['lang'] == 'zh' && page.data['event_date']
        next unless page.url.start_with?('/qifa-talk/past/', '/qifa-talk/upcoming/')
        event(page)
      end
      raise 'Duplicate event identifier' unless records.map { |e| e[:id] }.uniq.size == records.size

      site.data['newspaper'] = records.sort_by { |e| [e[:date], e[:id]] }.reverse
      site.pages.each do |page|
        key = @routes[page.data['chinese_url']]
        page.data['newspaper'] = key if key
      end
    end

    def pair(text)
      [text.to_s, @translator.translate(text)]
    end

    def event(page)
      fields = page.data
      number = page.basename[/\d+/]
      id = page.basename.match?(/^\d+$/) ? number : "F#{number}"
      @routes[page.url] = "issue-#{id}"
      name = pair(fields['title'].sub(/^.*?\d+\.\s*/, ''))
      name[1] = FILMS[id] if FILMS.key?(id)
      kind = fields['event_type'].to_s
      group = case kind
              when /电影/ then 'film'
              when /体验/ then 'walk'
              when /辩论/ then 'debate'
              else 'talk'
              end
      image = "#{id}.jpg"
      poster = fields['has_poster'] && File.file?(@site.in_source_dir('assets/images', image))
      # The full description lives in the Markdown, not the truncated front matter.
      lines = page.content.lines.grep(/^> /).map { |line| line[2..].strip.delete_prefix('💡 ').gsub('**', '') }
                  .reject { |line| line.empty? || line.include?('Topic Description') }
      lines = fields['description'].to_s.split("\n") if lines.empty?
      lines.map! { |line| line.sub(/^\d+\. /, '') } if id == 'F002'
      refs = page.content.scan(/^- \[(.*?)\]\((https:\/\/[^\s]+)\)\s*$/).map do |caption, href|
        row = lines.index { |line| line == caption || line.include?(href) }
        lines << caption unless row
        { row: row || lines.size - 1, href: href }
      end
      { id: id, name: name, date: Date.strptime(fields['event_date'], '%m/%d/%Y').iso8601,
        route: page.url, future: page.url.start_with?('/qifa-talk/upcoming/'), group: group,
        place: pair(fields['location']), host: fields['host'].to_s, kind: pair(kind),
        image: poster ? image : '', refs: refs, copy: lines.map { |line| pair(line) } }
    end
  end
end
